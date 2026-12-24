<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class PpmpItem extends Model {
    public const EXPENSE_CLASSES = ['MOOE', 'Capital Outlay'];
    public const MODES = ['Competitive Bidding', 'Limited Source Bidding', 'Direct Contracting', 'Direct Acquisition', 'Repeat Order', 'Small Value Procurement', 'Negotiated Procurement', 'Other'];
    public const STATUSES = ['Planned', 'For procurement', 'Ordered', 'Delivered', 'Cancelled'];
    public const SOURCES = ['manual', 'inventory', 'service_request', 'item_request'];
    protected $fillable = ['ppmp_plan_id','expense_class','category','item_name','specification','unit','unit_cost','monthly_qty','mode','justification','source','inventory_asset_ids','ticket_numbers','item_request_ids','procurement_status','remarks'];
    protected function casts(): array { return ['unit_cost' => 'float', 'monthly_qty' => 'array', 'inventory_asset_ids' => 'array', 'ticket_numbers' => 'array', 'item_request_ids' => 'array']; }
    public function plan() { return $this->belongsTo(PpmpPlan::class, 'ppmp_plan_id'); }
    public function totalQty(): int { return (int) array_sum($this->monthly_qty ?? []); }
    public function totalCost(): float { return round($this->totalQty() * (float) $this->unit_cost, 2); }
}
