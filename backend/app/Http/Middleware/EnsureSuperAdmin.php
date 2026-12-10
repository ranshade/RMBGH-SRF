<?php
namespace App\Http\Middleware;
use Closure;
use Illuminate\Http\Request;
class EnsureSuperAdmin {
    public function handle(Request $request, Closure $next) {
        if (!$request->user() || $request->user()->role !== 'it_super_admin') {
            return response()->json(['message'=>'Only IT Super Admin can access this endpoint.'],403);
        }
        return $next($request);
    }
}
