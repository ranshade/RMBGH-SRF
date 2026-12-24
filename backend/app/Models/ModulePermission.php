<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class ModulePermission extends Model {
    /** Module => what "edit" means for it. Keys are the sidebar names used by the app. */
    public const MODULES = [
        'Asset Management'       => 'Add, edit and delete IT inventory units and categories.',
        'Preventive Maintenance' => 'Create PM reports and log maintenance on units.',
        'System Requests'        => 'View: see all departments\' requests. Edit: also review them (IT section and status).',
        'PPMP'                   => 'Create and change the PPMP and its items.',
        'Item Requests'          => 'Approve or reject the new-item requests of departments.',
    ];
    public const LEVELS = ['view' => 1, 'edit' => 2];
    protected $fillable = ['user_id','module','level','granted_by'];
    public function user() { return $this->belongsTo(User::class); }

    /** module => level for this user. The Super Admin has edit on everything; only IT Admin accounts can be granted anything. */
    public static function mapFor(User $user): array {
        if ($user->role === 'it_super_admin') return array_fill_keys(array_keys(self::MODULES), 'edit');
        if ($user->role !== 'it_admin') return [];
        return static::where('user_id', $user->id)->whereIn('module', array_keys(self::MODULES))->pluck('level', 'module')->all();
    }

    /** Does the user have at least $level on any of these modules? */
    public static function allows(User $user, string $level, array $modules): bool {
        $need = self::LEVELS[$level] ?? 99;
        $map = self::mapFor($user);
        foreach ($modules as $m) if ((self::LEVELS[$map[$m] ?? ''] ?? 0) >= $need) return true;
        return false;
    }
}
