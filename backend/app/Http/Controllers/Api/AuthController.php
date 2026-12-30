<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\ModulePermission;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller {
    private const FIELDS = ['id','name','username','role','team','department','must_change_password'];

    /**
     * End users sign in with a username only. Admins must also send their password.
     * A username-only request can NEVER sign in an admin account.
     */
    public function login(Request $request) {
        $data = $request->validate(['username'=>['required','string','max:60'],'password'=>['nullable','string','max:200']]);
        $user = User::where('username', Str::lower(trim($data['username'])))->first();
        $password = $data['password'] ?? '';
        if ($user && !$user->is_active) throw ValidationException::withMessages(['username'=>['This account has been deactivated. Please contact the IT Department.']]);

        if ($password !== '') {
            if (!$user || !in_array($user->role, ['it_admin','it_super_admin'], true) || !$user->password || !Hash::check($password, $user->password)) {
                throw ValidationException::withMessages(['username'=>['Invalid username or password.']]);
            }
        } else {
            if (!$user) throw ValidationException::withMessages(['username'=>['No account found for that username. Create an account first.']]);
            if ($user->role !== 'employee') throw ValidationException::withMessages(['username'=>['Invalid username or password.']]);
        }
        return $this->session($user);
    }

    /** End-user self registration: first name, optional middle name, last name, and department. No password. */
    public function register(Request $request) {
        $data = $request->validate([
            'first_name'=>['required','string','min:2','max:60','regex:/^[\p{L}][\p{L} .\'’-]*$/u'],
            'middle_name'=>['nullable','string','max:60','regex:/^[\p{L}][\p{L} .\'’-]*$/u'],
            'last_name'=>['required','string','min:2','max:60','regex:/^[\p{L}][\p{L} .\'’-]*$/u'],
            'department'=>['required','string','min:2','max:120'],
        ],['regex'=>'The :attribute may only contain letters, spaces, periods, apostrophes, or hyphens.']);
        $first = trim(preg_replace('/\s+/', ' ', $data['first_name']));
        $middle = trim(preg_replace('/\s+/', ' ', $data['middle_name'] ?? ''));
        $last = trim(preg_replace('/\s+/', ' ', $data['last_name']));
        $name = trim(preg_replace('/\s+/', ' ', "$first $middle $last")); // no double space when there is no middle name

        // First-name initial + middle-name initial (if provided); when the user
        // entered a second name in first_name, use its initial as the middle initial.
        // Examples: "Naomi Noreen" + no middle name -> nnbuenafe;
        // "Naomi" + middle name "Noreen" -> nnbuenafe.
        $firstParts = preg_split('/\s+/', $first, -1, PREG_SPLIT_NO_EMPTY);
        $middleParts = $middle !== '' ? preg_split('/\s+/', $middle, -1, PREG_SPLIT_NO_EMPTY) : [];
        $firstInitial = mb_substr($firstParts[0] ?? '', 0, 1);
        $secondInitial = mb_substr($middleParts[0] ?? ($firstParts[1] ?? ''), 0, 1);
        $usernameStem = $firstInitial.$secondInitial.$last;
        $base = Str::lower(preg_replace('/[^A-Za-z0-9]/', '', Str::ascii($usernameStem)));
        if (strlen($base) < 2) {
            throw ValidationException::withMessages(['last_name'=>['Please enter a valid first and last name.']]);
        }

        $username = $base; $n = 1;
        while ($existing = User::where('username', $username)->first()) {
            // Same person registering again → just sign them back in.
            if ($existing->role === 'employee' && Str::lower($existing->name) === Str::lower($name)) {
                if (!$existing->is_active) throw ValidationException::withMessages(['username'=>['This account has been deactivated. Please contact the IT Department.']]);
                return $this->session($existing, 200, ['existing'=>true]);
            }
            $username = $base.(++$n); // different person with the same username → carias2, carias3…
        }

        $user = User::create(['name'=>$name,'username'=>$username,'department'=>trim($data['department']),'role'=>'employee']);
        return $this->session($user, 201, ['existing'=>false]);
    }

    public function me(Request $request) { return response()->json(['user'=>$this->userPayload($request->user())]); }
    /** The account's fields plus the IT Department modules it may open (module => view|edit). */
    private function userPayload($user): array { return $user->only(self::FIELDS) + ['permissions'=>ModulePermission::mapFor($user)]; }
    public function logout(Request $request) { \Illuminate\Support\Facades\DB::table('users')->where('id', $request->user()->id)->update(['last_seen_at' => null]); $request->user()->currentAccessToken()?->delete(); return response()->json(['message'=>'Logged out.']); }

    public function changePassword(Request $request) {
        $data = $request->validate([
            'current_password'=>['required','string','max:200'],
            'password'=>['required','string','max:200','confirmed','different:current_password',Password::min(10)->letters()->numbers()],
        ]);
        $user = $request->user();
        if (!$user->password || !Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages(['current_password'=>['The current password is incorrect.']]);
        }

        $user->forceFill(['password'=>$data['password'],'must_change_password'=>false])->save();
        $user->tokens()->whereKeyNot($user->currentAccessToken()->getKey())->delete();
        ActivityLog::record($user, 'Changed password', $user->username ?? $user->name);

        return response()->json(['message'=>'Password changed.','user'=>$this->userPayload($user)]);
    }

    private function session(User $user, int $status = 200, array $extra = []) {
        return response()->json(['token'=>$user->createToken('service-request')->plainTextToken,'user'=>$this->userPayload($user)] + $extra, $status);
    }
}