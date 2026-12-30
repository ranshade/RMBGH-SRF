<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
class AdminController extends Controller {
 private const ROLE_LABELS = ['employee'=>'Employee','it_admin'=>'IT Admin','it_super_admin'=>'Super Admin'];

 private function shapeUser(User $u): array {
   return ['id'=>$u->id,'name'=>$u->name,'username'=>$u->username,'email'=>$u->email,'role'=>$u->role,'team'=>$u->team ?: 'it','functional_group'=>$u->functional_group,'department'=>$u->department,'is_active'=>(bool)$u->is_active,'has_password'=>!empty($u->password),'must_change_password'=>(bool)$u->must_change_password,'created_at'=>$u->created_at];
 }
 public function users() { return response()->json(['data'=>User::query()->orderBy('name')->get()->map(fn($u)=>$this->shapeUser($u))->values()]); }

 /** Super Admin creates an account. Employees sign in with the generated username; IT staff get a temporary password they must change. */
 public function createUser(Request $request) {
   foreach (['first_name','middle_name','last_name','department'] as $f) if ($request->has($f) && is_string($request->input($f))) $request->merge([$f=>trim(preg_replace('/\s+/', ' ', $request->input($f)))]);
   $nameRule = ['string','max:60','regex:/^[\p{L}][\p{L} .\'’-]*$/u'];
   $data = $request->validate([
     'first_name'=>array_merge(['required','min:2'],$nameRule),
     'middle_name'=>array_merge(['nullable'],$nameRule),
     'last_name'=>array_merge(['required','min:2'],$nameRule),
     'department'=>['required','string','min:2','max:120'],
     'role'=>['required',Rule::in(['employee','it_admin','it_super_admin'])],
     'team'=>['sometimes',Rule::in(\App\Support\Teams::keys())],
     'password'=>['exclude_if:role,employee','required','string','min:10','max:200','regex:/[A-Za-z]/','regex:/\d/'],
   ],['regex'=>'The :attribute may only contain letters, spaces, periods, apostrophes, or hyphens.','password.regex'=>'The password must contain at least one letter and one number.']);
   $name = trim(preg_replace('/\s+/', ' ', $data['first_name'].' '.($data['middle_name'] ?? '').' '.$data['last_name']));
   $base = User::usernameBase($data['first_name'], $data['middle_name'] ?? '', $data['last_name']);
   if (strlen($base) < 2) return response()->json(['message'=>'Please enter a valid first and last name.','errors'=>['last_name'=>['Please enter a valid first and last name.']]],422);
   $username = $base; $n = 1;
   while ($existing = User::where('username',$username)->first()) {
     if (\Illuminate\Support\Str::lower($existing->name) === \Illuminate\Support\Str::lower($name)) return response()->json(['message'=>'An account for this person already exists ('.strtoupper($existing->username).').'],422);
     $username = $base.(++$n);
   }
   $isIt = $data['role'] !== 'employee';
   $user = User::create(['name'=>$name,'username'=>$username,'department'=>$data['department'],'role'=>$data['role'],'is_active'=>true,
     'team'=>$data['role'] === 'it_admin' ? ($data['team'] ?? 'it') : 'it',
     'password'=>$isIt ? $data['password'] : null,'must_change_password'=>$isIt]);
   ActivityLog::record($request->user(), 'Created '.self::ROLE_LABELS[$data['role']].' account', $username);
   return response()->json(['data'=>$this->shapeUser($user->fresh()),'username'=>$username],201);
 }
 public function updateUser(Request $request, User $user) {
   // Only block when the request actually tries to change your own role.
   abort_if($user->id === $request->user()->id && $request->has('role') && $request->input('role') !== 'it_super_admin', 422, 'You cannot remove your own Super Admin access.');
   if ($request->has('name')) $request->merge(['name'=>trim(preg_replace('/\s+/', ' ', (string)$request->input('name')))]);
   if ($request->has('department')) $request->merge(['department'=>trim(preg_replace('/\s+/', ' ', (string)$request->input('department')))]);
   $data=$request->validate([
     'name'=>['sometimes','required','string','min:2','max:160','regex:/^[\p{L}][\p{L} .\'’-]*$/u'],
     'role'=>['sometimes','required',Rule::in(['employee','it_admin','it_super_admin'])],
     'team'=>['sometimes','required',Rule::in(\App\Support\Teams::keys())],
     'department'=>['sometimes','required','string','min:2','max:120'],
     'password'=>['sometimes','required','string','min:10','max:200'],
     'is_active'=>['sometimes','required','boolean'],
     'functional_group'=>['sometimes','nullable',Rule::in(array_keys(\App\Support\FunctionalGroups::LABELS))],
   ],['name.regex'=>'The display name may only contain letters, spaces, periods, apostrophes, or hyphens.']);
   if (in_array(($data['role'] ?? $user->role), ['it_admin','it_super_admin'], true) && !$user->password && empty($data['password'])) return response()->json(['message'=>'Set a password of at least 10 characters when assigning an IT staff role.'],422);
   if (($data['is_active'] ?? true) === false && $user->id === $request->user()->id) abort(422, 'You cannot deactivate your own account.');
   if (isset($data['role']) && $user->role === 'it_super_admin' && $data['role'] !== 'it_super_admin' && User::where('role','it_super_admin')->where('is_active',true)->count() <= 1) abort(422, 'You cannot change the role of the last active Super Admin.');
   if (isset($data['is_active']) && $data['is_active'] === false && $user->role === 'it_super_admin' && User::where('role','it_super_admin')->where('is_active',true)->count() <= 1) abort(422, 'You cannot deactivate the last active Super Admin.');
   $oldRole = $user->role; $oldName = $user->name; $oldGroup = $user->functional_group;
   $user->update($data);
   if (isset($data['role']) && $data['role'] !== $oldRole) $user->tokens()->delete(); // force re-login with the new permissions
   $subject = $user->username ?? $user->name;
   if (isset($data['role']) && $data['role'] !== $oldRole) ActivityLog::record($request->user(), 'Changed role to '.self::ROLE_LABELS[$data['role']], $subject);
   if (isset($data['name']) && $data['name'] !== $oldName) ActivityLog::record($request->user(), 'Renamed user from '.mb_strimwidth($oldName,0,60,'…'), $subject);
   if (array_key_exists('is_active',$data)) ActivityLog::record($request->user(), $data['is_active'] ? 'Activated user account' : 'Deactivated user account', $subject);
   if (array_key_exists('functional_group',$data) && $data['functional_group'] !== $oldGroup) ActivityLog::record($request->user(), $data['functional_group'] ? 'Set functional group to '.\App\Support\FunctionalGroups::LABELS[$data['functional_group']] : 'Removed functional group', $subject);
   if (isset($data['department'])) ActivityLog::record($request->user(), 'Updated user department', $subject);
   return response()->json(['data'=>$this->shapeUser($user->fresh())]);
 }
 /** Super Admin issues a random temporary password for an IT staff account that forgot theirs. Shown once. */
 public function resetPassword(Request $request, User $user) {
   abort_if($user->id === $request->user()->id, 422, 'Use Change password (account menu) for your own account.');
   abort_unless($user->isItStaff(), 422, 'Employees sign in with a username only, so they have no password to reset.');
   $temporary = User::generateTemporaryPassword();
   $user->forceFill(['password'=>$temporary,'must_change_password'=>true])->save();
   $user->tokens()->delete(); // sign them out everywhere
   ActivityLog::record($request->user(), 'Reset password (temporary password issued)', $user->username ?? $user->name);
   return response()->json(['data'=>$this->shapeUser($user->fresh()),'temporary_password'=>$temporary])->header('Cache-Control','no-store');
 }
 public function deleteUser(Request $request, User $user) {
   abort_if($user->id === $request->user()->id, 422, 'You cannot delete your own account.');
   if ($user->role === 'it_super_admin' && User::where('role','it_super_admin')->where('is_active',true)->count() <= 1) abort(422, 'You cannot delete the last active Super Admin.');
   $subject = $user->username ?? $user->name;
   $user->tokens()->delete();
   $user->delete();
   ActivityLog::record($request->user(),'Deleted user account',$subject);
   return response()->json(['message'=>'User account deleted.']);
 }
 public function activityLogs() { return response()->json(['data'=>ActivityLog::latest()->latest('id')->limit(1000)->get()]); }
 public function settings() { return response()->json(['data'=>['portal_name'=>'RMBGH Helpdesk System','default_status'=>'Open','statuses'=>['Open','In progress','Waiting for user','Unable to complete','Resolved'],'severities'=>['Low','Medium','High','Critical'],'attachment_max_mb'=>5,'attachment_types'=>['PNG','JPG','JPEG','WEBP','GIF']]]); }
}
