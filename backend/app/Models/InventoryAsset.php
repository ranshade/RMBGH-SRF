<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class InventoryAsset extends Model {
    public const STATUSES = ['In use', 'In storage', 'Under repair', 'Defective', 'Disposed'];
    protected $fillable = ['department','name','category','brand','brand_model','serial_no','asset_tag','os','processor','memory','storage','year',
        'connection','power_supply','ups_serial_no','ups_description','quantity','status','location','assigned_to','date_acquired','remarks'];
    protected function casts(): array { return ['quantity'=>'integer','year'=>'integer','date_acquired'=>'date']; }
}
