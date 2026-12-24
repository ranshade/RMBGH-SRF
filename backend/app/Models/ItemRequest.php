<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class ItemRequest extends Model {
    public const STATUSES = ['Pending', 'Approved', 'Rejected', 'In PPMP', 'Fulfilled', 'Cancelled'];
    public const PRIORITIES = ['Low', 'Normal', 'High', 'Urgent'];
    protected $fillable = ['reference','requester_id','requester_name','department','category','item_name','specification','quantity','approved_quantity','on_hand','reason','priority','status','reviewed_by','reviewed_at','review_note','ppmp_item_id'];
    protected function casts(): array { return ['quantity'=>'integer','approved_quantity'=>'integer','on_hand'=>'integer','reviewed_at'=>'datetime']; }
    public function requester() { return $this->belongsTo(User::class, 'requester_id'); }
}
