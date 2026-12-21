<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class PageSetting extends Model {
    protected $fillable = ['page','enabled','updated_by'];
    protected function casts(): array { return ['enabled' => 'boolean']; }
}
