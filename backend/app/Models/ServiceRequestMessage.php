<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ServiceRequestMessage extends Model {
    protected $fillable = ['service_request_id','user_id','sender_name','sender_role','message','is_internal','seen_at'];
    protected function casts(): array { return ['is_internal'=>'boolean','seen_at'=>'datetime']; }
}
