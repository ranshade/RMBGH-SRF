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
        $assets = InventoryAsset::orderBy('category')->orderBy('name')->orderBy('id')->get();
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
        foreach (['name','category','brand_model','serial_no','asset_tag','location','assigned_to'] as $f) {
            if ($request->has($f) && is_string($request->input($f))) $request->merge([$f => trim(preg_replace('/\s+/', ' ', $request->input($f))) ?: null]);
        }
        return $request->validate([
            'name' => ['required','string','min:2','max:120'],
            'category' => ['required','string','min:2','max:60'],
            'brand_model' => ['nullable','string','max:120'],
            'serial_no' => ['nullable','string','max:80'],
            'asset_tag' => ['nullable','string','max:60', Rule::unique('inventory_assets','asset_tag')->ignore($asset?->id)],
            'quantity' => ['required','integer','min:1','max:10000'],
            'status' => ['required', Rule::in(InventoryAsset::STATUSES)],
            'location' => ['nullable','string','max:120'],
            'assigned_to' => ['nullable','string','max:120'],
            'date_acquired' => ['nullable','date','before_or_equal:today'],
            'remarks' => ['nullable','string','max:1000'],
        ], ['asset_tag.unique' => 'That asset tag is already used by another asset.', 'date_acquired.before_or_equal' => 'Date acquired cannot be in the future.']);
    }

    private function shape(InventoryAsset $a): array {
        return ['id'=>$a->id,'name'=>$a->name,'category'=>$a->category,'brand_model'=>$a->brand_model,'serial_no'=>$a->serial_no,'asset_tag'=>$a->asset_tag,
            'quantity'=>$a->quantity,'status'=>$a->status,'location'=>$a->location,'assigned_to'=>$a->assigned_to,
            'date_acquired'=>$a->date_acquired?->toDateString(),'remarks'=>$a->remarks,'created_at'=>$a->created_at?->toIso8601String(),'updated_at'=>$a->updated_at?->toIso8601String()];
    }
}
