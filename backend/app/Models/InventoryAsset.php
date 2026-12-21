<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class InventoryAsset extends Model {
    public const STATUSES = ['In use', 'In storage', 'Under repair', 'Defective', 'Disposed'];
    protected $fillable = ['department','name','category','brand','brand_model','serial_no','asset_tag','os','processor','memory','storage','year',
        'connection','power_supply','ups_serial_no','ups_description','quantity','status','location','assigned_to','date_acquired','remarks','pm_interval_months','last_pm_at','next_pm_due_on'];
    protected function casts(): array { return ['quantity'=>'integer','year'=>'integer','date_acquired'=>'date','pm_interval_months'=>'integer','last_pm_at'=>'date','next_pm_due_on'=>'date']; }
    public function pmLogs() { return $this->hasMany(InventoryPmLog::class); }

    /** Next preventive maintenance date: last PM (or, if none yet, the day the unit was added) plus the interval. Null when there is no schedule or the unit is disposed. */
    public function nextPmDue(): ?\Carbon\Carbon {
        if (!$this->pm_interval_months || $this->status === 'Disposed') return null;
        if ($this->next_pm_due_on) return $this->next_pm_due_on->copy()->startOfDay(); // the date written on the latest PM report
        $base = $this->last_pm_at ?? $this->created_at;
        return $base?->copy()->startOfDay()->addMonthsNoOverflow($this->pm_interval_months);
    }
}
