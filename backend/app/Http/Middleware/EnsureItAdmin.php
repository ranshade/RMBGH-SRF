<?php
namespace App\Http\Middleware;
use Closure;
use Illuminate\Http\Request;
class EnsureItAdmin {
    public function handle(Request $request, Closure $next) {
        if (!$request->user() || !in_array($request->user()->role, ['it_admin','it_super_admin'], true)) {
            return response()->json(['message'=>'Only authorized IT staff can access this endpoint.'],403);
        }
        return $next($request);
    }
}
