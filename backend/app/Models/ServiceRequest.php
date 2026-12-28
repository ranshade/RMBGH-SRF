<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ServiceRequest extends Model {
    protected $fillable = ['ticket_number','team','requester_name','department','title','category','priority','severity','description','screenshot_path','screenshot_image_id','status','assigned_to','reporter_id','resolved_at','troubleshooting_steps','assisted_by','assisted_by_name','unable_reason','unable_at'];
    protected function casts(): array { return ['resolved_at'=>'datetime']; }
    public function messages() { return $this->hasMany(ServiceRequestMessage::class)->orderBy('created_at')->orderBy('id'); }
    public function proofs() { return $this->hasMany(ServiceRequestProof::class)->orderBy('id'); }
    public function screenshot() { return $this->belongsTo(StoredImage::class,'screenshot_image_id'); }
    public function assignee() { return $this->belongsTo(User::class,'assigned_to'); }
    public function assistedBy() { return $this->belongsTo(User::class,'assisted_by'); }
    public function reporter() { return $this->belongsTo(User::class,'reporter_id'); }
}
