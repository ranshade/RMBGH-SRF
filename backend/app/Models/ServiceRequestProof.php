<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
/** A photo IT attaches to a request as proof the work was done (for example a repaired or replaced device). */
class ServiceRequestProof extends Model {
    protected $fillable = ['service_request_id','uploaded_by','uploader_name','caption','image_id'];
    public function image() { return $this->belongsTo(StoredImage::class,'image_id'); }
}
