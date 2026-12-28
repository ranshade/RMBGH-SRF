<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\ModulePermission;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Super Admin: who can view or change Asset Management, Preventive Maintenance and PPMP. */
class PermissionController extends Controller {
    private function row(User $u, $grants): array {
        return ['id'=>$u->id,'name'=>$u->name,'username'=>$u->username,'department'=>$u->department,'permissions'=>$grants->pluck('level', 'module')->all()];
    }

    public function index() {
        $users = User::where('role', 'it_admin')->where('is_active', true)->orderBy('name')->get();
        $grants = ModulePermission::whereIn('user_id', $users->pluck('id'))->get()->groupBy('user_id');
        return response()->json([
            'modules' => collect(ModulePermission::MODULES)->map(fn($d, $k) => ['key' => $k, 'description' => $d])->values(),
            'data' => $users->map(fn($u) => $this->row($u, $grants->get($u->id, collect())))->values(),
        ]);
    }

    public function update(Request $request) {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'module' => ['required', Rule::in(array_keys(ModulePermission::MODULES))],
            'level' => ['required', Rule::in(['none', 'view', 'edit'])],
        ]);
        $user = User::findOrFail($data['user_id']);
        abort_if($user->role !== 'it_admin' || !$user->is_active, 422, 'Only active IT Admin accounts can be given access. The Super Admin already has full access.');
        if ($data['level'] === 'none') ModulePermission::where('user_id', $user->id)->where('module', $data['module'])->get()->each->delete();
        else ModulePermission::updateOrCreate(['user_id' => $user->id, 'module' => $data['module']], ['level' => $data['level'], 'granted_by' => $request->user()->name]);
        $label = ['none' => 'No access', 'view' => 'View only', 'edit' => 'Can edit'][$data['level']];
        ActivityLog::record($request->user(), 'Set '.$data['module'].' access to "'.$label.'"', $user->name);
        return response()->json(['data' => $this->row($user, ModulePermission::where('user_id', $user->id)->get())]);
    }
}
