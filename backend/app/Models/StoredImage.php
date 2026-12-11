<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\UploadedFile;

/** Image bytes live in their own table so request lists never load them. */
class StoredImage extends Model {
    protected $fillable = ['mime_type','size','data'];
    protected $hidden = ['data'];

    public static function fromUpload(UploadedFile $file): self {
        return static::create(['mime_type'=>$file->getMimeType(),'size'=>$file->getSize(),'data'=>$file->getContent()]);
    }

    public function toResponse() {
        return response($this->data, 200, [
            'Content-Type'=>$this->mime_type,
            'Content-Length'=>(string) strlen($this->data),
            'Content-Disposition'=>'inline',
            'Cache-Control'=>'private, max-age=300',
            'X-Content-Type-Options'=>'nosniff',
        ]);
    }
}
