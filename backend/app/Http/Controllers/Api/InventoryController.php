<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\InventoryAsset;
use App\Models\InventoryCategory;
use App\Models\InventoryPmLog;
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

    public function categories() {
        return response()->json(['data' => InventoryCategory::orderBy('id')->pluck('name')]);
    }

    public function storeCategory(Request $request) {
        $request->merge(['name' => mb_strtoupper(trim(preg_replace('/\s+/', ' ', (string)$request->input('name'))))]);
        if (preg_match(InventoryCategory::PC_TYPES, $request->input('name'))) return response()->json(['message' => 'That type is already under PC.'], 422);
        $data = $request->validate(['name' => ['required','string','min:2','max:60', Rule::unique('inventory_categories','name')]],
            ['name.unique' => 'That category already exists.']);
        $category = InventoryCategory::create($data);
        ActivityLog::record($request->user(), 'Added IT inventory category', $category->name);
        return response()->json(['data' => $category->name], 201);
    }

    public function store(Request $request) {
        $asset = InventoryAsset::create($this->validated($request));
        ActivityLog::record($request->user(), 'Added IT inventory asset', $asset->name);
        return response()->json(['data' => $this->shape($asset)], 201);
    }

    public function update(Request $request, InventoryAsset $inventoryAsset) {
        $inventoryAsset->update($this->validated($request, $inventoryAsset));
        if ($inventoryAsset->wasChanged('pm_interval_months')) $inventoryAsset->update(['next_pm_due_on' => null]); // new schedule = count again from the last PM
        ActivityLog::record($request->user(), 'Updated IT inventory asset', $inventoryAsset->name);
        return response()->json(['data' => $this->shape($inventoryAsset->fresh())]);
    }

    public function destroy(Request $request, InventoryAsset $inventoryAsset) {
        $name = $inventoryAsset->name;
        $inventoryAsset->delete();
        ActivityLog::record($request->user(), 'Deleted IT inventory asset', $name);
        return response()->json(['message' => 'Asset deleted.']);
    }

    /* ------------------------------------------------------------------ preventive maintenance */

    /** History of PM visits for one unit, newest first. */
    public function pmLogs(InventoryAsset $inventoryAsset) {
        $logs = $inventoryAsset->pmLogs()->orderByDesc('performed_on')->orderByDesc('id')->limit(50)->get();
        return response()->json(['data' => $logs->map(fn($l) => ['id'=>$l->id,'performed_on'=>$l->performed_on->toDateString(),'performed_by'=>$l->performed_by,'result'=>$l->result,'notes'=>$l->notes,'reference_no'=>$l->reference_no,'has_report'=>!empty($l->checklist)])->values()]);
    }

    /** Every PM report, newest first (list view: no signatures or checklist rows). */
    public function pmReports() {
        $logs = InventoryPmLog::with('asset')->orderByDesc('performed_on')->orderByDesc('id')->limit(1000)->get();
        return response()->json(['data' => $logs->map(fn($l) => $this->shapeReport($l, false))->values()]);
    }

    /** One full report, including checklist and signatures, for viewing or printing. */
    public function pmReport(InventoryPmLog $inventoryPmLog) {
        return response()->json(['data' => $this->shapeReport($inventoryPmLog->load('asset'), true)]);
    }

    public function logPm(Request $request, InventoryAsset $inventoryAsset) {
        abort_if($inventoryAsset->status === 'Disposed', 422, 'A disposed unit has no preventive maintenance.');
        $logs = $this->recordPm(collect([$inventoryAsset]), $this->pmData($request), $request->user());
        return response()->json(['data' => $this->shape($inventoryAsset->fresh()), 'report_id' => $logs->first()->id], 201);
    }

    /** One PM visit covering many units (for example a whole department done in one day). */
    public function bulkLogPm(Request $request) {
        $data = $this->pmData($request, true);
        $assets = InventoryAsset::whereIn('id', $data['ids'])->where('status', '!=', 'Disposed')->get();
        abort_if($assets->isEmpty(), 422, 'None of the selected units can have preventive maintenance logged.');
        $this->recordPm($assets, $data, $request->user());
        return response()->json(['data' => $assets->map(fn($a) => $this->shape($a->fresh()))->values()], 201);
    }

    public function destroyPmLog(Request $request, InventoryPmLog $inventoryPmLog) {
        $asset = $inventoryPmLog->asset;
        $inventoryPmLog->delete();
        $this->syncPm($asset);
        ActivityLog::record($request->user(), 'Deleted IT inventory PM record', $asset->name);
        return response()->json(['data' => $this->shape($asset->fresh())]);
    }

    private function pmData(Request $request, bool $bulk = false): array {
        $rules = ['performed_on' => ['required','date_format:Y-m-d','before_or_equal:today'], 'performed_by' => ['nullable','string','max:120'],
            'result' => ['nullable', Rule::in(InventoryPmLog::RESULTS)], 'notes' => ['nullable','string','max:1000'],
            // Full report (the paper form). All optional so a quick log still works.
            'reference_no' => ['nullable','string','max:40', Rule::unique('inventory_pm_logs','reference_no')],
            'next_pm_date' => ['nullable','date_format:Y-m-d','after:performed_on'],
            'snapshot' => ['nullable','array'], 'snapshot.*' => ['nullable','string','max:150'],
            'checklist' => ['nullable','array','max:30'], 'checklist.*.item' => ['required','string','max:120'],
            'checklist.*.result' => ['required', Rule::in(InventoryPmLog::CHECK_RESULTS)], 'checklist.*.remarks' => ['nullable','string','max:200'],
            'noted_by' => ['nullable','string','max:120'],
            'serviced_signature' => ['nullable','string','max:300000','starts_with:data:image/png;base64,'],
            'noted_signature' => ['nullable','string','max:300000','starts_with:data:image/png;base64,']];
        if ($bulk) $rules += ['ids' => ['required','array','min:1','max:500'], 'ids.*' => ['integer']];
        return $request->validate($rules, ['performed_on.before_or_equal' => 'The PM date cannot be in the future.', 'next_pm_date.after' => 'The next PMS date must be after the PMS date.', 'reference_no.unique' => 'That reference no. is already used by another report.']);
    }

    /** Saves one PM report per unit and returns the created logs. With a checklist the overall result is worked out from it (any Fail = Needs repair). */
    private function recordPm($assets, array $d, $user) {
        $by = trim((string)($d['performed_by'] ?? '')) ?: $user->name;
        $checklist = $d['checklist'] ?? null;
        $result = $checklist ? (collect($checklist)->contains(fn($c) => $c['result'] === 'Fail') ? 'Needs repair' : 'Good') : ($d['result'] ?? 'Good');
        $logs = DB::transaction(function () use ($assets, $d, $by, $checklist, $result) {
            $created = collect();
            foreach ($assets as $a) {
                $log = InventoryPmLog::create(['inventory_asset_id' => $a->id, 'performed_on' => $d['performed_on'], 'performed_by' => $by, 'result' => $result, 'notes' => $d['notes'] ?? null,
                    'reference_no' => ($d['reference_no'] ?? null) ?: null, 'next_pm_date' => $d['next_pm_date'] ?? null, 'snapshot' => $d['snapshot'] ?? null, 'checklist' => $checklist,
                    'noted_by' => $d['noted_by'] ?? null, 'serviced_signature' => $d['serviced_signature'] ?? null, 'noted_signature' => $d['noted_signature'] ?? null]);
                if (!$log->reference_no) $log->update(['reference_no' => sprintf('PM-%s-%05d', date('Y'), $log->id)]);
                $this->syncPm($a);
                $created->push($log);
            }
            return $created;
        });
        ActivityLog::record($user, 'Logged IT inventory preventive maintenance', $assets->count() === 1 ? $assets->first()->name : $assets->count().' unit(s)');
        return $logs;
    }

    /** last_pm_at and the stored next due date always follow the newest PM report of the unit. */
    private function syncPm(InventoryAsset $a): void {
        $latest = InventoryPmLog::where('inventory_asset_id', $a->id)->orderByDesc('performed_on')->orderByDesc('id')->first();
        $a->update(['last_pm_at' => $latest?->performed_on, 'next_pm_due_on' => $latest?->next_pm_date]);
    }

    private function shapeReport(InventoryPmLog $l, bool $full): array {
        $a = $l->asset;
        $checks = collect($l->checklist ?? []);
        $out = ['id'=>$l->id,'reference_no'=>$l->reference_no,'performed_on'=>$l->performed_on->toDateString(),'next_pm_date'=>$l->next_pm_date?->toDateString(),
            'performed_by'=>$l->performed_by,'noted_by'=>$l->noted_by,'result'=>$l->result,'notes'=>$l->notes,'snapshot'=>$l->snapshot,'has_report'=>$checks->isNotEmpty(),
            'pass'=>$checks->where('result','Pass')->count(),'fail'=>$checks->where('result','Fail')->count(),'failed_items'=>$checks->where('result','Fail')->pluck('item')->values(),
            'asset'=>$a ? ['id'=>$a->id,'name'=>$a->name,'brand'=>$a->brand,'brand_model'=>$a->brand_model,'category'=>$a->category,'department'=>$a->department,'asset_tag'=>$a->asset_tag] : null];
        if ($full) $out += ['checklist'=>$l->checklist ?? [],'serviced_signature'=>$l->serviced_signature,'noted_signature'=>$l->noted_signature];
        return $out;
    }

    /** Delete every unit of one department (department = null means the units that have none). The browser asks for a typed confirmation first. */
    public function bulkDelete(Request $request) {
        $body = $request->validate(['department' => ['present','nullable','string','max:120']]);
        $name = isset($body['department']) ? trim($body['department']) : '';
        $query = $name === '' ? InventoryAsset::whereNull('department') : InventoryAsset::where('department', $name);
        $count = DB::transaction(fn() => $query->get()->each->delete()->count());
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
            'pm_interval_months' => ['nullable','integer', Rule::in([1,3,6,12])], // preventive maintenance every N months; null = no schedule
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
        if (!empty($out['category']) && preg_match(InventoryCategory::PC_TYPES, $out['category'])) $out['category'] = 'PC';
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
        foreach (InventoryCategory::pluck('name') as $v) $known['category'][mb_strtolower($v)] = $v; // the category list's spelling wins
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
            'date_acquired'=>$a->date_acquired?->toDateString(),'remarks'=>$a->remarks,
            'pm_interval_months'=>$a->pm_interval_months,'last_pm_at'=>$a->last_pm_at?->toDateString(),'next_pm_due'=>$a->nextPmDue()?->toDateString(),'created_at'=>$a->created_at?->toIso8601String(),'updated_at'=>$a->updated_at?->toIso8601String()];
    }
}
