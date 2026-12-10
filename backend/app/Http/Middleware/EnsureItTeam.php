<?php
namespace App\Http\Middleware;
use Closure;
use Illuminate\Http\Request;
/** Equipment borrowing belongs to the IT team: Super Admin and IT Admin only (not Bio-Med staff). */
class EnsureItTeam {
    public function handle(Request $request, Closure $next) {
        $u = $request->user();
        if (!$u || !($u->role === 'it_super_admin' || ($u->role === 'it_admin' && $u->teamKey() === 'it'))) {
            return response()->json(['message'=>'Only the IT team can access equipment borrowing.'],403);
        }
        return $next($request);
    }
}
