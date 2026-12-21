<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class PpmpPlan extends Model {
    public const STATUSES = ['Draft', 'Submitted', 'Approved'];
    protected $fillable = ['fiscal_year','office','status','prepared_by','approved_by','remarks'];
    protected function casts(): array { return ['fiscal_year' => 'integer']; }
    public function items() { return $this->hasMany(PpmpItem::class); }
    /** Approved plans are locked: only the procurement progress of each item may change. */
    public function locked(): bool { return $this->status === 'Approved'; }
}
