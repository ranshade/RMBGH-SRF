<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class ActivityLog extends Model {
    protected $fillable = ['user_id','user_name','action','subject'];
    public static function record($user, string $action, ?string $subject = null): void {
        static::create(['user_id'=>$user?->id,'user_name'=>$user?->name ?? 'System','action'=>$action,'subject'=>$subject]);
    }
    public function user() { return $this->belongsTo(User::class); }
}
