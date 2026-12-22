<?php
namespace App\Http\Middleware;
use App\Models\ModulePermission;
use Closure;
use Illuminate\Http\Request;

/** Usage: EnsureModuleAccess::class.':view,Asset Management,PPMP' (any of the listed modules) or ':edit,PPMP'. */
class EnsureModuleAccess {
    public function handle(Request $request, Closure $next, string $level, string ...$modules) {
        $user = $request->user();
        if ($user && ModulePermission::allows($user, $level, $modules)) return $next($request);
        return response()->json(['message' => $level === 'edit'
            ? 'You do not have permission to change this. Ask the Super Admin for edit access.'
            : 'You do not have access to this page. Ask the Super Admin for access.'], 403);
    }
}
