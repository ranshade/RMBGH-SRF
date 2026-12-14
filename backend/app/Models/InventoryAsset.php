<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class InventoryAsset extends Model {
    public const STATUSES = ['In use', 'In storage', 'Under repair', 'Defective', 'Disposed'];
    protected $fillable = ['name','category','brand_model','serial_no','asset_tag','quantity','status','location','assigned_to','date_acquired','remarks'];
    protected function casts(): array { return ['quantity'=>'integer','date_acquired'=>'date']; }
}
