<?php
namespace App\Models;
use App\Support\FunctionalGroups;
use Illuminate\Database\Eloquent\Model;

class PortalNotification extends Model {
    protected $table = 'portal_notifications';
    protected $fillable = ['user_id','service_request_id','borrow_request_id','type','title','body','remarks','read_at'];
    protected function casts(): array { return ['read_at'=>'datetime']; }
    public function serviceRequest() { return $this->belongsTo(ServiceRequest::class); }
    public function borrowRequest() { return $this->belongsTo(BorrowRequest::class); }

    /** Notify one user about a ServiceRequest or a BorrowRequest. */
    public static function toUser(?int $userId, ServiceRequest|BorrowRequest $subject, string $type, string $title, ?string $body = null, ?string $remarks = null): void {
        if (!$userId) return;
        static::create([
            'user_id'=>$userId,
            'service_request_id'=>$subject instanceof ServiceRequest ? $subject->id : null,
            'borrow_request_id'=>$subject instanceof BorrowRequest ? $subject->id : null,
            'type'=>$type,'title'=>$title,'body'=>$body ? mb_strimwidth($body, 0, 220, '…') : null,
            'remarks'=>$remarks ? mb_strimwidth($remarks, 0, 500, '…') : null, // the approver's own words, shown apart from the message
        ]);
    }

    /** Notify every active IT Admin / Super Admin, except the person who caused the event. */
    public static function toItStaff(ServiceRequest|BorrowRequest $subject, string $type, string $title, ?string $body = null, ?int $exceptUserId = null): void {
        // The Super Admin hears everything; staff only what was sent to their team (borrowing belongs to IT).
        $team = $subject instanceof ServiceRequest ? ($subject->team ?: 'it') : 'it';
        User::where('is_active', true)
            ->where(fn($q) => $q->where('role', 'it_super_admin')->orWhere(fn($w) => $w->where('role', 'it_admin')->where('team', $team)))
            ->when($exceptUserId, fn($q) => $q->where('id', '!=', $exceptUserId))
            ->get()
            ->filter(fn($u) => !$subject instanceof ServiceRequest || FunctionalGroups::receives($u, $subject))
            ->each(fn($u) => static::toUser($u->id, $subject, $type, $title, $body));
    }
}
