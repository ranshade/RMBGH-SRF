<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemRequestFile extends Model {
    protected $fillable = ['system_request_id', 'name', 'size', 'data'];
    protected $hidden = ['data'];
}
