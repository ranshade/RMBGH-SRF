<?php
namespace App\Http\Middleware;
use Closure;
use Illuminate\Http\Request;
/** While an account still has an admin-issued temporary password, only change-password / me / logout work. */
class EnsurePasswordChanged {
    public function handle(Request $request, Closure $next) {
        $user = $request->user();
        if ($user && $user->must_change_password && !$request->is('api/me', 'api/logout', 'api/change-password')) {
            return response()->json(['message' => 'You must set a new password before continuing.', 'code' => 'password_change_required'], 403);
        }
        return $next($request);
    }
}
