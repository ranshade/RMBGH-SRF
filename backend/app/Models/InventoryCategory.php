<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class InventoryCategory extends Model {
    /** Types that belong under PC and are not categories of their own. */
    public const PC_TYPES = '/^(all[ -]?in[ -]?one|aio|desktop( pc)?|monitor)$/i';

    protected $fillable = ['name'];
}
