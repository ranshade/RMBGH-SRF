<?php
namespace App\Http\Middleware;

use App\Models\ActivityLog;
use App\Support\Audit;
use Closure;
use Illuminate\Http\Request;

/**
 * Safety net for traceability: every successful change by an IT Admin or Super Admin ends up in the Activity Logs.
 * Controllers that already write a log get the old/new values attached; anything they missed gets its own entry.
 */
class AuditStaffChanges
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();
        if ($request->isMethodSafe() || !in_array($user?->role, ['it_admin', 'it_super_admin'], true) || $request->is('api/notifications/read', 'api/logout')) {
            return $next($request);
        }

        Audit::start();
        try {
            $response = $next($request);
            if ($response->getStatusCode() < 400) $this->write($user);
            return $response;
        } finally {
            Audit::stop();
        }
    }

    private function write($user): void
    {
        $changes = Audit::changes();
        if (!$changes) return;

        if ($logs = Audit::logs()) {
            foreach ($logs as $log) $log->update(['details' => $changes]);
            return;
        }

        $first = $changes[0];
        $action = ucfirst($first['event']).' '.str_replace('ppmp', 'PPMP', strtolower($first['type'])).(count($changes) > 1 ? ' and related records' : '');
        ActivityLog::record($user, $action, $first['record'])->update(['details' => $changes]);
    }
}
