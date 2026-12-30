<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
/** Who among the IT staff is signed in. Staff browsers call ping() every 30 seconds. */
class PresenceController extends Controller {
    /** No heartbeat for this long (browser closed, PC off) counts as not signed in. */
    private const ACTIVE_MINUTES = 5;

    public function ping(Request $request) {
        // Query builder on purpose: a heartbeat is not a change to record in the Activity Logs.
        DB::table('users')->where('id', $request->user()->id)->update(['last_seen_at' => now()]);
        return response()->noContent();
    }

    public function index() {
        $since = now()->subMinutes(self::ACTIVE_MINUTES);
        $staff = User::where('role', 'it_admin')->where('team', 'it')->where('is_active', true)->get()->map(fn ($u) => [
            'id' => $u->id,
            'name' => $u->name,
            'functional_group' => $u->functional_group,
            'active' => $u->last_seen_at !== null && $since->lte($u->last_seen_at),
        ])->values();
        return response()->json(['data' => $staff]);
    }
}
