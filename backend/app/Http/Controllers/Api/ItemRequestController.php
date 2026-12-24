<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\InventoryAsset;
use App\Models\InventoryCategory;
use App\Models\ItemRequest;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Requests for new items (for example a department that does not have enough PCs). Approved ones go to the PPMP. */
class ItemRequestController extends Controller {
    private function shape(ItemRequest $r): array {
        return ['id'=>$r->id,'reference'=>$r->reference,'requester'=>$r->requester_name,'department'=>$r->department,'category'=>$r->category,'item_name'=>$r->item_name,'specification'=>$r->specification,
            'quantity'=>$r->quantity,'approved_quantity'=>$r->approved_quantity,'on_hand'=>$r->on_hand,'reason'=>$r->reason,'priority'=>$r->priority,'status'=>$r->status,
            'reviewed_by'=>$r->reviewed_by,'reviewed_at'=>$r->reviewed_at?->toIso8601String(),'review_note'=>$r->review_note,'ppmp_item_id'=>$r->ppmp_item_id,'created_at'=>$r->created_at?->toIso8601String()];
    }

    /** How many units of a type a department has in the inventory (disposed ones do not count). */
    private function onHand(string $department, string $category): int {
        return (int) InventoryAsset::whereRaw('LOWER(department) = ?', [mb_strtolower($department)])->whereRaw('LOWER(category) = ?', [mb_strtolower($category)])->where('status', '!=', 'Disposed')->sum('quantity');
    }

    /** For the form: the item types, and what the person's own department already has of each. */
    public function options(Request $request) {
        $dept = trim((string) $request->user()->department);
        $counts = $dept === '' ? [] : InventoryAsset::whereRaw('LOWER(department) = ?', [mb_strtolower($dept)])->where('status', '!=', 'Disposed')->selectRaw('category, SUM(quantity) as n')->groupBy('category')->pluck('n', 'category')->map(fn($n) => (int) $n)->all();
        return response()->json(['categories' => InventoryCategory::orderBy('id')->pluck('name')->values(), 'department' => $dept, 'on_hand' => $counts]);
    }

    /** The person's own requests. */
    public function mine(Request $request) {
        return response()->json(['data' => ItemRequest::where('requester_id', $request->user()->id)->orderByDesc('id')->get()->map(fn($r) => $this->shape($r))->values()]);
    }

    public function store(Request $request) {
        $user = $request->user();
        $dept = trim((string) $user->department);
        abort_if($dept === '', 422, 'Your account has no department. Ask the IT Department to set it first.');
        $categories = InventoryCategory::pluck('name')->all();
        $data = $request->validate([
            'category' => ['required', 'string', 'max:60', Rule::in([...$categories, 'Other'])],
            'item_name' => ['required', 'string', 'min:2', 'max:160'],
            'quantity' => ['required', 'integer', 'min:1', 'max:500'],
            'specification' => ['nullable', 'string', 'max:1000'],
            'reason' => ['required', 'string', 'min:10', 'max:1000'],
            'priority' => ['required', Rule::in(ItemRequest::PRIORITIES)],
        ], ['reason.min' => 'Explain why the department needs it (at least 10 characters).']);
        $item = ItemRequest::create($data + ['requester_id' => $user->id, 'requester_name' => $user->name, 'department' => $dept, 'status' => 'Pending',
            'on_hand' => $data['category'] === 'Other' ? null : $this->onHand($dept, $data['category'])]);
        $item->update(['reference' => sprintf('IR-%s-%05d', date('Y'), $item->id)]);
        ActivityLog::record($user, 'Requested a new item', $item->reference.' · '.$item->item_name.' × '.$item->quantity);
        return response()->json(['data' => $this->shape($item->fresh())], 201);
    }

    public function cancel(Request $request, ItemRequest $itemRequest) {
        abort_unless($itemRequest->requester_id === $request->user()->id, 403, 'You can only cancel your own request.');
        abort_if($itemRequest->status !== 'Pending', 422, 'Only a pending request can be cancelled.');
        $itemRequest->update(['status' => 'Cancelled']);
        ActivityLog::record($request->user(), 'Cancelled an item request', $itemRequest->reference);
        return response()->json(['data' => $this->shape($itemRequest->fresh())]);
    }

    /* ----------------------------------------------------------------- IT side */

    public function index() {
        return response()->json(['data' => ItemRequest::orderByDesc('id')->limit(1000)->get()->map(fn($r) => $this->shape($r))->values()]);
    }

    /** Approve (with how many), reject (with a reason), or put it back to pending. */
    public function review(Request $request, ItemRequest $itemRequest) {
        abort_if(in_array($itemRequest->status, ['In PPMP', 'Fulfilled', 'Cancelled'], true), 422, match ($itemRequest->status) {
            'In PPMP' => 'This request is already in the PPMP. Remove it from the PPMP first.', 'Fulfilled' => 'This request is already fulfilled.', default => 'The requester cancelled this request.' });
        $data = $request->validate([
            'status' => ['required', Rule::in(['Pending', 'Approved', 'Rejected'])],
            'approved_quantity' => ['nullable', 'integer', 'min:1', 'max:'.$itemRequest->quantity],
            'review_note' => ['nullable', 'string', 'max:500'],
        ], ['approved_quantity.max' => 'You cannot approve more than was asked for ('.$itemRequest->quantity.').']);
        if ($data['status'] === 'Rejected' && mb_strlen(trim((string) ($data['review_note'] ?? ''))) < 5) abort(422, 'Tell the department why it was not approved.');
        $pending = $data['status'] === 'Pending';
        $itemRequest->update([
            'status' => $data['status'],
            'approved_quantity' => $data['status'] === 'Approved' ? ($data['approved_quantity'] ?? $itemRequest->quantity) : null,
            'review_note' => $pending ? null : ($data['review_note'] ?? null),
            'reviewed_by' => $pending ? null : $request->user()->name, 'reviewed_at' => $pending ? null : now(),
        ]);
        ActivityLog::record($request->user(), $pending ? 'Put an item request back to pending' : ($data['status'] === 'Approved' ? 'Approved an item request' : 'Rejected an item request'), $itemRequest->reference);
        return response()->json(['data' => $this->shape($itemRequest->fresh())]);
    }
}
