<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\InventoryAsset;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

/** IT Department asset inventory. Routes are Super Admin only (see routes/api.php). */
class InventoryController extends Controller {
    private const TEXT = ['department','name','category','brand','brand_model','serial_no','asset_tag','os','processor','memory','storage','connection','power_supply','ups_serial_no','ups_description','location','assigned_to'];
    private const BLANKISH = ['serial_no','asset_tag','ups_serial_no']; // "n/a", "none", "-" in the old Excel sheet mean "no value"
    // Fields that feed the dropdowns: a value that already exists (any capitalisation) reuses the existing spelling, so only genuinely new values appear.
    private const CANON = ['department','category','brand','os','processor','memory','storage','connection','power_supply'];
    private const LABELS = ['category'=>'type','brand'=>'description (brand)','brand_model'=>'model','asset_tag'=>'property no.','serial_no'=>'serial no.','os'=>'OS',
        'ups_serial_no'=>'power supply serial no.','ups_description'=>'power supply description','assigned_to'=>'user','date_acquired'=>'date acquired'];

    public function index() {
        $assets = InventoryAsset::orderBy('department')->orderBy('brand')->orderBy('name')->orderBy('id')->get();
        return response()->json(['data' => $assets->map(fn($a) => $this->shape($a))->values()]);
    }

    public function store(Request $request) {
        $asset = InventoryAsset::create($this->validated($request));
        ActivityLog::record($request->user(), 'Added IT inventory asset', $asset->name);
        return response()->json(['data' => $this->shape($asset)], 201);
    }

    public function update(Request $request, InventoryAsset $inventoryAsset) {
        $inventoryAsset->update($this->validated($request, $inventoryAsset));
        ActivityLog::record($request->user(), 'Updated IT inventory asset', $inventoryAsset->name);
        return response()->json(['data' => $this->shape($inventoryAsset->fresh())]);
    }

    public function destroy(Request $request, InventoryAsset $inventoryAsset) {
        $name = $inventoryAsset->name;
        $inventoryAsset->delete();
        ActivityLog::record($request->user(), 'Deleted IT inventory asset', $name);
        return response()->json(['message' => 'Asset deleted.']);
    }

    /** Delete every unit of one department (department = null means the units that have none). The browser asks for a typed confirmation first. */
    public function bulkDelete(Request $request) {
        $body = $request->validate(['department' => ['present','nullable','string','max:120']]);
        $name = isset($body['department']) ? trim($body['department']) : '';
        $query = $name === '' ? InventoryAsset::whereNull('department') : InventoryAsset::where('department', $name);
        $count = DB::transaction(fn() => $query->delete());
        if ($count > 0) ActivityLog::record($request->user(), 'Deleted IT inventory department', ($name !== '' ? $name : 'No department').' ('.$count.' record(s))');
        return response()->json(['deleted' => $count]);
    }

    /**
     * Bulk add from an uploaded Excel sheet (the browser reads the file and sends the rows).
     * dry_run=true only checks the rows and reports what would be added or skipped; nothing is saved.
     * Units whose property no. or serial no. is already in the inventory (or repeated in the file) are skipped, never overwritten.
     */
    public function import(Request $request) {
        $body = $request->validate(['rows' => ['required','array','min:1','max:2000'], 'dry_run' => ['nullable','boolean']]);
        $dry = (bool)($body['dry_run'] ?? false);
        $known = $this->known();
        $tags = InventoryAsset::whereNotNull('asset_tag')->pluck('asset_tag')->mapWithKeys(fn($v) => [mb_strtolower($v) => true])->all();
        $serials = InventoryAsset::whereNotNull('serial_no')->pluck('serial_no')->mapWithKeys(fn($v) => [mb_strtolower($v) => true])->all();
        $ready = []; $skipped = [];

        foreach ($body['rows'] as $i => $raw) {
            if (!is_array($raw)) { $skipped[] = $this->skipped($i, $raw, 'Not a valid row.'); continue; }
            $raw['quantity'] = $raw['quantity'] ?? 1;
            $wanted = trim((string)($raw['status'] ?? ''));
            $raw['status'] = collect(InventoryAsset::STATUSES)->first(fn($s) => strcasecmp($s, $wanted) === 0) ?? 'In use';
            $data = $this->normalize($raw, $known);
            $v = Validator::make($data, $this->rules(null), $this->messages(), self::LABELS);
            if ($v->fails()) { $skipped[] = $this->skipped($i, $raw, $v->errors()->first()); continue; }
            $data = $v->validated();
            $tag = mb_strtolower($data['asset_tag'] ?? ''); $serial = mb_strtolower($data['serial_no'] ?? '');
            if ($tag !== '' && isset($tags[$tag])) { $skipped[] = $this->skipped($i, $raw, 'Property no. is already in the inventory or repeated in the file.'); continue; }
            if ($serial !== '' && isset($serials[$serial])) { $skipped[] = $this->skipped($i, $raw, 'Serial no. is already in the inventory or repeated in the file.'); continue; }
            if ($tag !== '') $tags[$tag] = true;
            if ($serial !== '') $serials[$serial] = true;
            $ready[] = $this->finish($data);
        }

        if (!$dry && $ready) {
            DB::transaction(function () use ($ready) { foreach ($ready as $d) InventoryAsset::create($d); });
            ActivityLog::record($request->user(), 'Imported IT inventory from Excel', count($ready).' unit(s)');
        }
        return response()->json(['dry_run' => $dry, 'created' => count($ready), 'skipped' => $skipped]);
    }

    private function skipped(int|string $ref, mixed $raw, string $why): array {
        return ['ref' => $ref, 'row' => is_array($raw) ? ($raw['row'] ?? null) : null, 'sheet' => is_array($raw) ? ($raw['sheet'] ?? null) : null, 'reason' => $why];
    }

    private function validated(Request $request, ?InventoryAsset $asset = null): array {
        $known = $this->known();
        $data = $this->normalize($request->all(), $known);
        return $this->finish(Validator::make($data, $this->rules($asset), $this->messages(), self::LABELS)->validate());
    }

    private function rules(?InventoryAsset $asset): array {
        return [
            'department' => ['required','string','min:2','max:120'],
            'name' => ['nullable','string','max:120'],
            'category' => ['required','string','min:2','max:60'], // "Type" in the form
            'brand' => ['nullable','string','max:80'],             // "Description" in the sheet
            'brand_model' => ['nullable','string','max:120'],
            'serial_no' => ['nullable','string','max:80'],
            'asset_tag' => ['nullable','string','max:60', Rule::unique('inventory_assets','asset_tag')->ignore($asset?->id)], // "Property no."
            'os' => ['nullable','string','max:80'],
            'processor' => ['nullable','string','max:120'],
            'memory' => ['nullable','string','max:40'],
            'storage' => ['nullable','string','max:60'],
            'year' => ['nullable','integer','min:1990','max:'.(date('Y') + 1)],
            'connection' => ['nullable','string','max:40'],
            'power_supply' => ['nullable','string','max:40'],
            'ups_serial_no' => ['nullable','string','max:80'],     // power supply's own serial no.
            'ups_description' => ['nullable','string','max:120'],  // power supply's own description
            'quantity' => ['required','integer','min:1','max:10000'],
            'status' => ['required', Rule::in(InventoryAsset::STATUSES)],
            'location' => ['nullable','string','max:120'],
            'assigned_to' => ['nullable','string','max:120'],      // "User"
            'date_acquired' => ['nullable','date','before_or_equal:today'],
            'remarks' => ['nullable','string','max:1000'],
        ];
    }

    private function messages(): array {
        return ['asset_tag.unique' => 'That property no. is already used by another asset.', 'date_acquired.before_or_equal' => 'Date acquired cannot be in the future.'];
    }

    /** Trim, turn "n/a" into blank, and reuse the spelling of values that already exist. $known is updated so later rows in one import agree. */
    private function normalize(array $in, array &$known): array {
        $out = $in;
        foreach (self::TEXT as $f) {
            if (!array_key_exists($f, $in)) continue;
            $v = is_string($in[$f]) ? trim(preg_replace('/\s+/', ' ', $in[$f])) : $in[$f];
            if (is_string($v) && in_array($f, self::BLANKISH, true) && preg_match('/^(n\/?a|none|-+)$/i', $v)) $v = '';
            $out[$f] = ($v === '' || $v === null) ? null : (string)$v;
        }
        foreach (self::CANON as $f) {
            if (empty($out[$f])) continue;
            $key = mb_strtolower($out[$f]);
            $known[$f][$key] ??= $out[$f];
            $out[$f] = $known[$f][$key];
        }
        if (array_key_exists('year', $out) && ($out['year'] === '' || $out['year'] === null)) $out['year'] = null;
        return $out;
    }

    private function known(): array {
        $known = [];
        foreach (self::CANON as $f) foreach (InventoryAsset::whereNotNull($f)->distinct()->pluck($f) as $v) $known[$f][mb_strtolower($v)] = $v;
        return $known;
    }

    /** No name typed: build one from brand + model (or the type). */
    private function finish(array $data): array {
        if (empty($data['name'])) $data['name'] = trim(($data['brand'] ?? '').' '.($data['brand_model'] ?? '')) ?: $data['category'];
        return $data;
    }

    private function shape(InventoryAsset $a): array {
        return ['id'=>$a->id,'department'=>$a->department,'name'=>$a->name,'category'=>$a->category,'brand'=>$a->brand,'brand_model'=>$a->brand_model,
            'serial_no'=>$a->serial_no,'asset_tag'=>$a->asset_tag,'os'=>$a->os,'processor'=>$a->processor,'memory'=>$a->memory,'storage'=>$a->storage,'year'=>$a->year,
            'connection'=>$a->connection,'power_supply'=>$a->power_supply,'ups_serial_no'=>$a->ups_serial_no,'ups_description'=>$a->ups_description,
            'quantity'=>$a->quantity,'status'=>$a->status,'location'=>$a->location,'assigned_to'=>$a->assigned_to,
            'date_acquired'=>$a->date_acquired?->toDateString(),'remarks'=>$a->remarks,'created_at'=>$a->created_at?->toIso8601String(),'updated_at'=>$a->updated_at?->toIso8601String()];
    }
}
