<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\InventoryAsset;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** IT Department asset inventory. Routes are Super Admin only (see routes/api.php). */
class InventoryController extends Controller {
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

    private function validated(Request $request, ?InventoryAsset $asset = null): array {
        $text = ['department','name','category','brand','brand_model','serial_no','asset_tag','os','processor','memory','storage','connection','power_supply','ups_serial_no','ups_description','location','assigned_to'];
        $blankish = ['serial_no','asset_tag','ups_serial_no']; // "n/a", "none", "-" in the old Excel sheet mean "no value"
        foreach ($text as $f) {
            if (!$request->has($f) || !is_string($request->input($f))) continue;
            $v = trim(preg_replace('/\s+/', ' ', $request->input($f)));
            if (in_array($f, $blankish, true) && preg_match('/^(n\/?a|none|-+)$/i', $v)) $v = '';
            $request->merge([$f => $v ?: null]);
        }
        $data = $request->validate([
            'department' => ['required','string','min:2','max:120'],
            'name' => ['nullable','string','max:120'],
            'category' => ['required','string','min:2','max:60'], // "Type" in the form: Desktop, All-in-One, Laptop…
            'brand' => ['nullable','string','max:80'],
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
            'ups_serial_no' => ['nullable','string','max:80'],
            'ups_description' => ['nullable','string','max:120'],
            'quantity' => ['required','integer','min:1','max:10000'],
            'status' => ['required', Rule::in(InventoryAsset::STATUSES)],
            'location' => ['nullable','string','max:120'],
            'assigned_to' => ['nullable','string','max:120'], // "User"
            'date_acquired' => ['nullable','date','before_or_equal:today'],
            'remarks' => ['nullable','string','max:1000'],
        ], ['asset_tag.unique' => 'That property no. is already used by another asset.', 'date_acquired.before_or_equal' => 'Date acquired cannot be in the future.']);
        // UPS details only make sense when a UPS is listed.
        if (!preg_match('/ups/i', (string)($data['power_supply'] ?? ''))) { $data['ups_serial_no'] = null; $data['ups_description'] = null; }
        // No name typed: build one from brand + model (or the type).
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
