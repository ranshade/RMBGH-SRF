<?php
namespace App\Models;
use App\Support\Audit;
use App\Support\ItEmployees;
use Illuminate\Database\Eloquent\Model;
class ActivityLog extends Model {
    protected $fillable = ['user_id','user_name','action','subject','details'];
    protected $casts = ['details' => 'array'];
    public static function record($user, string $action, ?string $subject = null): self {
        $name = $user?->name ?? 'System';
        // Shared Super Admin account: also name the IT employee who was using it.
        $request = request();
        if ($user && $request->user()?->id === $user->id && ($acting = ItEmployees::acting($request)) !== $user->name) $name .= ' ('.$acting.')';
        $log = static::create(['user_id'=>$user?->id,'user_name'=>mb_strimwidth($name,0,120,'…'),'action'=>mb_strimwidth($action,0,180,'…'),'subject'=>$subject === null ? null : mb_strimwidth($subject,0,120,'…')]);
        Audit::logged($log);
        return $log;
    }
    public function user() { return $this->belongsTo(User::class); }
}
