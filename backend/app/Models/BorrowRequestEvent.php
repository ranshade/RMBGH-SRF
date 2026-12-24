<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

/** One step in the life of a borrow request, with the remarks of the person who did it. */
class BorrowRequestEvent extends Model {
    protected $fillable = ['borrow_request_id','status','actor_id','actor_name','remarks'];
    public function request() { return $this->belongsTo(BorrowRequest::class, 'borrow_request_id'); }
}
