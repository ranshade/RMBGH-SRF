<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

/** One preventive maintenance visit on an inventory unit. */
class InventoryPmLog extends Model {
    public const RESULTS = ['Good', 'Needs repair'];
    public const CHECK_RESULTS = ['Pass', 'Fail', 'N/A'];
    protected $fillable = ['inventory_asset_id','performed_on','performed_by','result','notes','reference_no','next_pm_date','snapshot','checklist','noted_by','serviced_signature','noted_signature'];
    protected function casts(): array { return ['performed_on' => 'date', 'next_pm_date' => 'date', 'snapshot' => 'array', 'checklist' => 'array']; }
    public function asset() { return $this->belongsTo(InventoryAsset::class, 'inventory_asset_id'); }
}
