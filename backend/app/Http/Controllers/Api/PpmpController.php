<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\ItemRequest;
use App\Models\PpmpItem;
use App\Models\PpmpPlan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Super Admin: the IT Department's PPMP (Project Procurement Management Plan). */
class PpmpController extends Controller {
    private function shapePlan(PpmpPlan $p): array {
        $items = $p->relationLoaded('items') ? $p->items : $p->items()->get();
        return ['id'=>$p->id,'fiscal_year'=>$p->fiscal_year,'office'=>$p->office,'status'=>$p->status,'prepared_by'=>$p->prepared_by,'approved_by'=>$p->approved_by,'remarks'=>$p->remarks,
            'items_count'=>$items->count(),'total_cost'=>round($items->where('procurement_status','!=','Cancelled')->sum(fn($i) => $i->totalCost()), 2),'updated_at'=>$p->updated_at?->toIso8601String()];
    }

    private function shapeItem(PpmpItem $i): array {
        $months = array_map('intval', array_pad(array_slice($i->monthly_qty ?? [], 0, 12), 12, 0));
        return ['id'=>$i->id,'plan_id'=>$i->ppmp_plan_id,'expense_class'=>$i->expense_class,'category'=>$i->category,'item_name'=>$i->item_name,'specification'=>$i->specification,'unit'=>$i->unit,
            'unit_cost'=>(float) $i->unit_cost,'monthly_qty'=>$months,'total_qty'=>array_sum($months),'total_cost'=>$i->totalCost(),'mode'=>$i->mode,'justification'=>$i->justification,'source'=>$i->source,
            'inventory_asset_ids'=>$i->inventory_asset_ids ?? [],'ticket_numbers'=>$i->ticket_numbers ?? [],'item_request_ids'=>$i->item_request_ids ?? [],'procurement_status'=>$i->procurement_status,'remarks'=>$i->remarks];
    }

    /* ----------------------------------------------------------------- plans */

    public function plans() {
        $plans = PpmpPlan::with('items')->orderByDesc('fiscal_year')->get();
        return response()->json(['data' => $plans->map(fn($p) => $this->shapePlan($p))->values()]);
    }

    public function storePlan(Request $request) {
        $data = $request->validate([
            'fiscal_year' => ['required','integer','min:2000','max:2100','unique:ppmp_plans,fiscal_year'],
            'office' => ['nullable','string','max:120'], 'prepared_by' => ['nullable','string','max:120'], 'remarks' => ['nullable','string','max:1000'],
            'copy_from' => ['nullable','integer','exists:ppmp_plans,id'],
        ], ['fiscal_year.unique' => 'There is already a PPMP for that fiscal year.']);
        $plan = DB::transaction(function () use ($data) {
            $plan = PpmpPlan::create(['fiscal_year'=>$data['fiscal_year'],'office'=>$data['office'] ?? 'Information Technology Department','prepared_by'=>$data['prepared_by'] ?? null,'remarks'=>$data['remarks'] ?? null,'status'=>'Draft']);
            if (!empty($data['copy_from'])) { // carry the items over; procurement progress starts again
                foreach (PpmpItem::where('ppmp_plan_id', $data['copy_from'])->get() as $i) {
                    PpmpItem::create(['ppmp_plan_id'=>$plan->id,'expense_class'=>$i->expense_class,'category'=>$i->category,'item_name'=>$i->item_name,'specification'=>$i->specification,'unit'=>$i->unit,'unit_cost'=>$i->unit_cost,
                        'monthly_qty'=>$i->monthly_qty,'mode'=>$i->mode,'justification'=>$i->justification,'source'=>'manual','procurement_status'=>'Planned']);
                }
            }
            return $plan;
        });
        ActivityLog::record($request->user(), 'Created PPMP', 'FY '.$plan->fiscal_year);
        return response()->json(['data' => $this->shapePlan($plan->fresh('items'))], 201);
    }

    public function updatePlan(Request $request, PpmpPlan $ppmpPlan) {
        $data = $request->validate([
            'office' => ['sometimes','required','string','max:120'], 'status' => ['sometimes',Rule::in(PpmpPlan::STATUSES)],
            'prepared_by' => ['sometimes','nullable','string','max:120'], 'approved_by' => ['sometimes','nullable','string','max:120'], 'remarks' => ['sometimes','nullable','string','max:1000'],
        ]);
        if (!$data) abort(422, 'Nothing to update.');
        $newStatus = $data['status'] ?? $ppmpPlan->status;
        $approver = array_key_exists('approved_by', $data) ? $data['approved_by'] : $ppmpPlan->approved_by;
        if ($newStatus === 'Approved' && !trim((string) $approver)) throw ValidationException::withMessages(['approved_by' => ['Enter who approved this PPMP.']]);
        if ($newStatus === 'Approved' && $ppmpPlan->items()->count() === 0) throw ValidationException::withMessages(['status' => ['Add at least one item before approving.']]);
        if ($ppmpPlan->locked() && ($data['status'] ?? 'Approved') === 'Approved' && array_diff_key($data, ['remarks' => 1, 'status' => 1])) abort(422, 'This PPMP is approved. Reopen it to change the details.');
        if ($newStatus !== 'Approved' && isset($data['status'])) $data['approved_by'] = null; // reopened: needs a new approval
        $old = $ppmpPlan->status;
        $ppmpPlan->update($data);
        if ($newStatus !== $old) ActivityLog::record($request->user(), 'Changed PPMP status to '.$newStatus, 'FY '.$ppmpPlan->fiscal_year);
        return response()->json(['data' => $this->shapePlan($ppmpPlan->fresh('items'))]);
    }

    public function destroyPlan(Request $request, PpmpPlan $ppmpPlan) {
        abort_if($ppmpPlan->status !== 'Draft', 422, 'Only a draft PPMP can be deleted. Reopen it first.');
        $year = $ppmpPlan->fiscal_year;
        $ppmpPlan->delete();
        ActivityLog::record($request->user(), 'Deleted PPMP', 'FY '.$year);
        return response()->json(['message' => 'PPMP deleted.']);
    }

    /* ----------------------------------------------------------------- items */

    public function items(PpmpPlan $ppmpPlan) {
        return response()->json(['data' => $ppmpPlan->items()->orderBy('expense_class','desc')->orderBy('id')->get()->map(fn($i) => $this->shapeItem($i))->values()]);
    }

    private function itemRules(): array {
        return [
            'expense_class' => ['required',Rule::in(PpmpItem::EXPENSE_CLASSES)], 'category' => ['nullable','string','max:60'],
            'item_name' => ['required','string','min:2','max:160'], 'specification' => ['nullable','string','max:2000'], 'unit' => ['required','string','max:30'],
            'unit_cost' => ['required','numeric','min:0','max:999999999.99'],
            'monthly_qty' => ['required','array','size:12'], 'monthly_qty.*' => ['required','integer','min:0','max:1000000'],
            'mode' => ['required',Rule::in(PpmpItem::MODES)], 'justification' => ['nullable','string','max:1000'],
            'source' => ['sometimes',Rule::in(PpmpItem::SOURCES)],
            'inventory_asset_ids' => ['nullable','array','max:200'], 'inventory_asset_ids.*' => ['integer','exists:inventory_assets,id'],
            'ticket_numbers' => ['nullable','array','max:100'], 'ticket_numbers.*' => ['string','max:40'],
            'item_request_ids' => ['nullable','array','max:200'], 'item_request_ids.*' => ['integer','exists:item_requests,id'],
            'procurement_status' => ['sometimes',Rule::in(PpmpItem::STATUSES)], 'remarks' => ['nullable','string','max:1000'],
        ];
    }

    public function storeItem(Request $request, PpmpPlan $ppmpPlan) {
        abort_if($ppmpPlan->locked(), 422, 'This PPMP is approved. Reopen it to add items.');
        $data = $request->validate($this->itemRules());
        if (array_sum($data['monthly_qty']) < 1) throw ValidationException::withMessages(['monthly_qty' => ['Enter a quantity for at least one month.']]);
        $item = $ppmpPlan->items()->create($data);
        $this->syncRequests($item);
        ActivityLog::record($request->user(), 'Added a PPMP item', 'FY '.$ppmpPlan->fiscal_year.' · '.$item->item_name);
        return response()->json(['data' => $this->shapeItem($item)], 201);
    }

    public function updateItem(Request $request, PpmpItem $ppmpItem) {
        $plan = $ppmpItem->plan;
        if ($plan->locked()) { // approved: only the procurement progress and remarks
            $data = $request->validate(['procurement_status' => ['sometimes',Rule::in(PpmpItem::STATUSES)], 'remarks' => ['sometimes','nullable','string','max:1000']]);
        } else {
            $rules = array_map(fn($r) => array_merge(['sometimes'], array_filter($r, fn($x) => $x !== 'required')), $this->itemRules());
            $data = $request->validate($rules);
            if (isset($data['monthly_qty']) && array_sum($data['monthly_qty']) < 1) throw ValidationException::withMessages(['monthly_qty' => ['Enter a quantity for at least one month.']]);
        }
        if (!$data) abort(422, 'Nothing to update.');
        $ppmpItem->update($data);
        $this->syncRequests($ppmpItem->fresh());
        ActivityLog::record($request->user(), 'Updated a PPMP item', 'FY '.$plan->fiscal_year.' · '.$ppmpItem->item_name);
        return response()->json(['data' => $this->shapeItem($ppmpItem->fresh())]);
    }

    /** Keep the item requests behind a PPMP line in step with it: In PPMP while planned, Fulfilled once delivered, Approved again if cancelled. */
    private function syncRequests(PpmpItem $item): void {
        $ids = $item->item_request_ids ?? [];
        if (!$ids) return;
        $status = match ($item->procurement_status) { 'Delivered' => 'Fulfilled', 'Cancelled' => 'Approved', default => 'In PPMP' };
        ItemRequest::whereIn('id', $ids)->whereIn('status', ['Approved', 'In PPMP', 'Fulfilled'])->get()->each->update(['status' => $status, 'ppmp_item_id' => $status === 'Approved' ? null : $item->id]);
    }

    public function destroyItem(Request $request, PpmpItem $ppmpItem) {
        $plan = $ppmpItem->plan;
        abort_if($plan->locked(), 422, 'This PPMP is approved. Reopen it to remove items.');
        $name = $ppmpItem->item_name;
        ItemRequest::where('ppmp_item_id', $ppmpItem->id)->whereIn('status', ['In PPMP', 'Fulfilled'])->get()->each->update(['status' => 'Approved', 'ppmp_item_id' => null]); // the requests are waiting again
        $ppmpItem->delete();
        ActivityLog::record($request->user(), 'Removed a PPMP item', 'FY '.$plan->fiscal_year.' · '.$name);
        return response()->json(['message' => 'Item removed.']);
    }
}
