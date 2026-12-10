<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class BorrowItem extends Model {
    protected $fillable = ['name','category','asset_tag','description','quantity','is_active'];
    protected function casts(): array { return ['is_active'=>'boolean','quantity'=>'integer']; }
    public function requests() { return $this->hasMany(BorrowRequest::class); }
    /** Units reserved (Approved) or out (Borrowed). Use with withSum(... as committed). */
    public function committedQty(): int { return (int)$this->requests()->whereIn('status', BorrowRequest::COMMITTED)->sum('quantity'); }
}
