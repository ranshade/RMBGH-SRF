<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\BorrowItem;
use App\Models\BorrowRequest;
use App\Models\BorrowRequestEvent;
use App\Models\PortalNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Equipment borrowing — completely separate from service requests. */
class BorrowController extends Controller {
    private const MAX_LOAN_DAYS = 90;

    /* ------------------------------------------------------------------ employee */

    /** Active items with how many units are free right now. */
    public function items() {
        $items = BorrowItem::where('is_active', true)->withSum(['requests as committed' => fn($q) => $q->whereIn('status', BorrowRequest::COMMITTED)], 'quantity')->orderBy('category')->orderBy('name')->get();
        return response()->json(['data' => $items->map(fn($i) => $this->shapeItem($i))->values()]);
    }

    public function mine(Request $request) {
        $rows = BorrowRequest::with(['item','handler','events'])->where('borrower_id', $request->user()->id)->latest('id')->get();
        return response()->json(['data' => $rows->map(fn($b) => $this->shape($b))->values()]);
    }

    public function store(Request $request) {
        $data = $request->validate([
            'borrow_item_id' => ['required', 'integer'],
            'quantity' => ['required', 'integer', 'min:1', 'max:100'],
            'purpose' => ['required', 'string', 'min:5', 'max:1000'],
            'date_needed' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'expected_return_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:date_needed'],
        ], ['date_needed.after_or_equal' => 'The date needed cannot be in the past.', 'expected_return_date.after_or_equal' => 'The return date must be on or after the date needed.']);
        if (now()->parse($data['date_needed'])->diffInDays($data['expected_return_date']) > self::MAX_LOAN_DAYS) {
            throw ValidationException::withMessages(['expected_return_date' => 'Items can be borrowed for up to '.self::MAX_LOAN_DAYS.' days at a time.']);
        }
        $user = $request->user();
        $borrow = DB::transaction(function () use ($data, $user) {
            $item = BorrowItem::lockForUpdate()->find($data['borrow_item_id']);
            if (!$item || !$item->is_active) throw ValidationException::withMessages(['borrow_item_id' => 'That item is not available for borrowing.']);
            $free = $item->quantity - $item->committedQty();
            if ($data['quantity'] > $free) throw ValidationException::withMessages(['quantity' => $free > 0 ? "Only {$free} available right now." : 'No units are available right now.']);
            do { $ref = 'BR-'.now()->format('Y').'-'.strtoupper(bin2hex(random_bytes(3))); } while (BorrowRequest::where('reference', $ref)->exists());
            return BorrowRequest::create([
                'reference' => $ref, 'borrow_item_id' => $item->id, 'borrower_id' => $user->id, 'borrower_name' => $user->name,
                'department' => $user->department ?: 'Unassigned', 'quantity' => $data['quantity'], 'purpose' => trim($data['purpose']),
                'date_needed' => $data['date_needed'], 'expected_return_date' => $data['expected_return_date'], 'status' => 'Pending',
            ]);
        });
        $borrow->load(['item', 'handler', 'events']);
        ActivityLog::record($user, 'Requested to borrow '.$borrow->item->name, $borrow->reference);
        PortalNotification::toItStaff($borrow, 'borrow_new', 'New borrow request', "{$user->name}: {$borrow->item->name} × {$borrow->quantity}", $user->id);
        return response()->json(['data' => $this->shape($borrow)], 201);
    }

    /** Borrower withdraws a request that has not been handed over yet. */
    public function cancel(Request $request, BorrowRequest $borrowRequest) {
        $user = $request->user();
        abort_unless($borrowRequest->borrower_id === $user->id, 403, 'You can only cancel your own borrow requests.');
        abort_unless(in_array($borrowRequest->status, ['Pending', 'Approved'], true), 422, "A {$borrowRequest->status} request can no longer be cancelled.");
        $borrowRequest->update(['status' => 'Cancelled']);
        $borrowRequest->events()->create(['status' => 'Cancelled', 'actor_id' => $user->id, 'actor_name' => $user->name]);
        $borrowRequest->load(['item', 'handler', 'events']);
        ActivityLog::record($user, 'Cancelled borrow request', $borrowRequest->reference);
        PortalNotification::toItStaff($borrowRequest, 'borrow_status', 'Borrow request cancelled', "{$user->name} cancelled {$borrowRequest->item->name} × {$borrowRequest->quantity}.", $user->id);
        return response()->json(['data' => $this->shape($borrowRequest)]);
    }

    /* ------------------------------------------------------------------ IT staff: requests */

    public function index(Request $request) {
        $query = BorrowRequest::with(['item', 'handler', 'events']);
        if ($request->filled('status')) $query->where('status', $request->input('status'));
        if ($request->filled('search')) {
            $s = '%'.addcslashes($request->string('search')->toString(), '%_\\').'%';
            $query->where(fn($q) => $q->where('reference', 'like', $s)->orWhere('borrower_name', 'like', $s)->orWhere('department', 'like', $s)
                ->orWhereHas('item', fn($i) => $i->where('name', 'like', $s)->orWhere('asset_tag', 'like', $s)));
        }
        return response()->json(['data' => $query->latest('id')->get()->map(fn($b) => $this->shape($b))->values()]);
    }

    /** Approve, reject, hand over (Borrowed) or receive back (Returned). */
    public function transition(Request $request, BorrowRequest $borrowRequest) {
        $data = $request->validate(['status' => ['required', Rule::in(['Approved', 'Rejected', 'Borrowed', 'Returned'])], 'remarks' => ['nullable', 'string', 'max:500']]);
        $allowed = ['Approved' => ['Pending'], 'Rejected' => ['Pending', 'Approved'], 'Borrowed' => ['Approved'], 'Returned' => ['Borrowed']];
        $target = $data['status'];
        if ($target === 'Rejected' && trim((string)($data['remarks'] ?? '')) === '') throw ValidationException::withMessages(['remarks' => 'Please give a reason for rejecting this request.']);
        $staff = $request->user();

        DB::transaction(function () use ($borrowRequest, $target, $data, $allowed, $staff) {
            $borrowRequest->refresh();
            if (!in_array($borrowRequest->status, $allowed[$target], true)) abort(422, "A {$borrowRequest->status} request cannot be changed to {$target}.");
            if ($target === 'Approved') {
                $item = BorrowItem::lockForUpdate()->findOrFail($borrowRequest->borrow_item_id);
                $free = $item->quantity - $item->committedQty();
                if ($borrowRequest->quantity > $free) abort(422, "Not enough stock to approve this request ({$free} available).");
            }
            $stamps = ['Approved' => 'approved_at', 'Borrowed' => 'borrowed_at', 'Returned' => 'returned_at'];
            $update = ['status' => $target, 'handled_by' => $staff->id];
            if (isset($stamps[$target])) $update[$stamps[$target]] = now();
            $note = trim((string)($data['remarks'] ?? ''));
            if ($note !== '') $update['remarks'] = $note;
            $borrowRequest->update($update);
            // Every step keeps who did it and what they wrote, so the borrower sees the whole story.
            $borrowRequest->events()->create(['status' => $target, 'actor_id' => $staff->id, 'actor_name' => $staff->name, 'remarks' => $note !== '' ? $note : null]);
        });
        $borrowRequest->load(['item', 'handler', 'events']);
        $labels = ['Approved' => 'Approved borrow request', 'Rejected' => 'Rejected borrow request', 'Borrowed' => 'Released borrowed item', 'Returned' => 'Received returned item'];
        ActivityLog::record($staff, $labels[$target], $borrowRequest->reference);
        $messages = [
            'Approved' => ['Borrow request approved', 'Your request for %s was approved. Please pick it up from IT.'],
            'Rejected' => ['Borrow request rejected', 'Your request for %s was rejected.'],
            'Borrowed' => ['Item released', '%s was released to you. Please return it by '.$borrowRequest->expected_return_date->format('M j, Y').'.'],
            'Returned' => ['Item returned', 'Thanks! %s was marked as returned.'],
        ];
        $what = "{$borrowRequest->item->name} × {$borrowRequest->quantity}";
        $types = ['Approved' => 'borrow_approved', 'Rejected' => 'borrow_rejected', 'Borrowed' => 'borrow_released', 'Returned' => 'borrow_returned'];
        $note = trim((string)($data['remarks'] ?? '')); // what the approver wrote for THIS step, shown to the borrower as remarks
        PortalNotification::toUser($borrowRequest->borrower_id, $borrowRequest, $types[$target], $messages[$target][0], sprintf($messages[$target][1], $what), $note !== '' ? $note : null);
        return response()->json(['data' => $this->shape($borrowRequest)]);
    }

    /* ------------------------------------------------------------------ IT staff: inventory */

    public function adminItems() {
        $items = BorrowItem::withSum(['requests as committed' => fn($q) => $q->whereIn('status', BorrowRequest::COMMITTED)], 'quantity')->withCount('requests')->orderBy('category')->orderBy('name')->get();
        return response()->json(['data' => $items->map(fn($i) => $this->shapeItem($i))->values()]);
    }

    public function storeItem(Request $request) {
        $item = BorrowItem::create($this->validateItem($request));
        ActivityLog::record($request->user(), 'Added borrowable item', $item->name);
        return response()->json(['data' => $this->shapeItem($item->loadSum(['requests as committed' => fn($q) => $q->whereIn('status', BorrowRequest::COMMITTED)], 'quantity')->loadCount('requests'))], 201);
    }

    public function updateItem(Request $request, BorrowItem $borrowItem) {
        $data = $this->validateItem($request, $borrowItem);
        $committed = $borrowItem->committedQty();
        if ($data['quantity'] < $committed) throw ValidationException::withMessages(['quantity' => "{$committed} unit(s) are currently reserved or borrowed, so the total cannot be lower than that."]);
        $borrowItem->update($data);
        ActivityLog::record($request->user(), 'Updated borrowable item', $borrowItem->name);
        return response()->json(['data' => $this->shapeItem($borrowItem->loadSum(['requests as committed' => fn($q) => $q->whereIn('status', BorrowRequest::COMMITTED)], 'quantity')->loadCount('requests'))]);
    }

    public function deleteItem(Request $request, BorrowItem $borrowItem) {
        abort_if($borrowItem->requests()->exists(), 422, 'This item has borrow history, so it cannot be deleted. Deactivate it instead.');
        $name = $borrowItem->name;
        $borrowItem->delete();
        ActivityLog::record($request->user(), 'Deleted borrowable item', $name);
        return response()->json(['message' => 'Item deleted.']);
    }

    /* ------------------------------------------------------------------ helpers */

    private function validateItem(Request $request, ?BorrowItem $item = null): array {
        foreach (['name', 'category', 'asset_tag'] as $f) if ($request->has($f) && is_string($request->input($f))) $request->merge([$f => trim(preg_replace('/\s+/', ' ', $request->input($f))) ?: null]);
        return $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'category' => ['required', 'string', 'min:2', 'max:60'],
            'asset_tag' => ['nullable', 'string', 'max:60', Rule::unique('borrow_items', 'asset_tag')->ignore($item?->id)],
            'description' => ['nullable', 'string', 'max:500'],
            'quantity' => ['required', 'integer', 'min:1', 'max:1000'],
            'is_active' => ['required', 'boolean'],
        ], ['asset_tag.unique' => 'That asset tag is already used by another item.']);
    }

    private function shapeItem(BorrowItem $i): array {
        $committed = (int)($i->committed ?? 0);
        return ['id' => $i->id, 'name' => $i->name, 'category' => $i->category, 'asset_tag' => $i->asset_tag, 'description' => $i->description,
            'quantity' => $i->quantity, 'committed' => $committed, 'available' => max(0, $i->quantity - $committed), 'is_active' => (bool)$i->is_active,
            'request_count' => $i->requests_count ?? null];
    }

    private function shape(BorrowRequest $b): array {
        return [
            'id' => $b->id, 'reference' => $b->reference, 'status' => $b->status,
            'overdue' => $b->status === 'Borrowed' && $b->expected_return_date->lt(today()),
            'item' => ['id' => $b->item?->id, 'name' => $b->item?->name ?? 'Deleted item', 'category' => $b->item?->category, 'asset_tag' => $b->item?->asset_tag],
            'quantity' => $b->quantity, 'purpose' => $b->purpose, 'borrower' => $b->borrower_name, 'department' => $b->department,
            'date_needed' => $b->date_needed->toDateString(), 'expected_return_date' => $b->expected_return_date->toDateString(),
            'remarks' => $b->remarks, 'handled_by' => $b->handler?->name,
            'events' => $b->relationLoaded('events') ? $b->events->map(fn($e) => ['status' => $e->status, 'by' => $e->actor_name, 'remarks' => $e->remarks, 'at' => $e->created_at?->toIso8601String()])->values() : [],
            'approved_at' => $b->approved_at?->toIso8601String(), 'borrowed_at' => $b->borrowed_at?->toIso8601String(), 'returned_at' => $b->returned_at?->toIso8601String(),
            'created_at' => $b->created_at?->toIso8601String(),
        ];
    }
}
