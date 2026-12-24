<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemRequest extends Model {
    protected $fillable = ['reference', 'requester_id', 'department', 'title', 'status', 'data', 'it'];
    protected $casts = ['data' => 'array', 'it' => 'array'];

    /** File bytes are left out so lists stay light. */
    public function files() { return $this->hasMany(SystemRequestFile::class)->select(['id', 'system_request_id', 'name', 'size']); }
}
