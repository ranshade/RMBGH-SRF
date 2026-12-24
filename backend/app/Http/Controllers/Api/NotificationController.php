<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\PortalNotification;
use Illuminate\Http\Request;

class NotificationController extends Controller {
    /** Latest notifications for the signed-in user plus the total unread count. */
    public function index(Request $request) {
        $userId = $request->user()->id;
        $items = PortalNotification::with(['serviceRequest:id,ticket_number,title,status','borrowRequest:id,reference,status,quantity,borrow_item_id','borrowRequest.item:id,name'])
            ->where('user_id', $userId)->latest('id')->limit(30)->get()
            ->map(function($n) {
                $base = ['id'=>$n->id,'type'=>$n->type,'title'=>$n->title,'message'=>$n->body,'remarks'=>$n->remarks,'read'=>$n->read_at !== null,'created_at'=>$n->created_at?->toIso8601String()];
                if ($n->serviceRequest) return $base + ['kind'=>'request','ticket_number'=>$n->serviceRequest->ticket_number,'subject'=>$n->serviceRequest->title,'status'=>$n->serviceRequest->status];
                if ($n->borrowRequest) return $base + ['kind'=>'borrow','ticket_number'=>$n->borrowRequest->reference,'subject'=>($n->borrowRequest->item?->name ?? 'Equipment').' × '.$n->borrowRequest->quantity,'status'=>$n->borrowRequest->status];
                return null;
            })->filter()->values();
        $unread = PortalNotification::where('user_id', $userId)->whereNull('read_at')->count();
        return response()->json(['data'=>$items,'unread_count'=>$unread]);
    }

    /** Mark as read: { all: true } | { ticket_number: "SR-…" or "BR-…" } | { ids: [1,2] } */
    public function markRead(Request $request) {
        $data = $request->validate([
            'all'=>['sometimes','boolean'],
            'ticket_number'=>['sometimes','string','max:32'],
            'ids'=>['sometimes','array','max:100'],
            'ids.*'=>['integer'],
        ]);
        $query = PortalNotification::where('user_id', $request->user()->id)->whereNull('read_at');
        if (!empty($data['ticket_number'])) {
            $ref = $data['ticket_number'];
            $query->where(fn($q) => $q
                ->whereIn('service_request_id', fn($s) => $s->select('id')->from('service_requests')->where('ticket_number', $ref))
                ->orWhereIn('borrow_request_id', fn($s) => $s->select('id')->from('borrow_requests')->where('reference', $ref)));
        }
        elseif (!empty($data['ids'])) $query->whereIn('id', $data['ids']);
        elseif (empty($data['all'])) return response()->json(['message'=>'Nothing to mark as read.'], 422);
        $query->update(['read_at'=>now()]);
        return response()->json(['message'=>'Notifications marked as read.']);
    }
}
