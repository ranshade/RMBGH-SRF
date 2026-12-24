<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class BorrowRequest extends Model {
    public const COMMITTED = ['Approved','Borrowed'];
    protected $fillable = ['reference','borrow_item_id','borrower_id','borrower_name','department','quantity','purpose','date_needed','expected_return_date','status','remarks','handled_by','approved_at','borrowed_at','returned_at'];
    protected function casts(): array {
        return ['date_needed'=>'date','expected_return_date'=>'date','approved_at'=>'datetime','borrowed_at'=>'datetime','returned_at'=>'datetime'];
    }
    public function item() { return $this->belongsTo(BorrowItem::class,'borrow_item_id'); }
    public function borrower() { return $this->belongsTo(User::class,'borrower_id'); }
    public function handler() { return $this->belongsTo(User::class,'handled_by'); }
    public function events() { return $this->hasMany(BorrowRequestEvent::class)->orderBy('id'); }
}
