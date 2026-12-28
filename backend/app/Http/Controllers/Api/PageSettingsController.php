<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\ModulePermission;
use App\Models\PageSetting;
use App\Support\PortalPages;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Page activation / deactivation. */
class PageSettingsController extends Controller {
    /** live, development (shows "Page Under Development") or hidden (not in the menu, cannot be opened). */
    private function stateOf(?PageSetting $s): string { return !$s ? 'live' : ($s->hidden ? 'hidden' : ($s->enabled ? 'live' : 'development')); }

    private function row(string $page, ?PageSetting $s): array {
        $meta = PortalPages::LIST[$page];
        $state = $this->stateOf($s);
        return ['key'=>$page,'audience'=>$meta['audience'],'description'=>$meta['description'],'hideable'=>PortalPages::hideable($page),'state'=>$state,'enabled'=>$state === 'live',
            'updated_by'=>$state !== 'live' ? $s->updated_by : null,'updated_at'=>$state !== 'live' ? $s->updated_at?->toIso8601String() : null];
    }

    /** Any signed-in user: which pages are under development, which are hidden, and their own module permissions. */
    public function disabled(Request $request) {
        $settings = PageSetting::whereIn('page', PortalPages::keys())->get();
        return response()->json([
            'data' => $settings->filter(fn($s) => $this->stateOf($s) === 'development')->pluck('page')->values(),
            'hidden' => $settings->filter(fn($s) => $this->stateOf($s) === 'hidden')->pluck('page')->values(),
            'permissions' => ModulePermission::mapFor($request->user()), // so a change in Settings shows up without signing in again
        ]);
    }

    /** Super Admin: every switchable page with its state. */
    public function index() {
        $settings = PageSetting::all()->keyBy('page');
        return response()->json(['data' => collect(PortalPages::keys())->map(fn($p) => $this->row($p, $settings->get($p)))->values()]);
    }

    public function update(Request $request) {
        $data = $request->validate([
            'page' => ['required', Rule::in(PortalPages::keys())],
            'state' => ['required_without:enabled', Rule::in(['live', 'development', 'hidden'])],
            'enabled' => ['required_without:state', 'boolean'], // older clients: on = live, off = under development
        ]);
        $state = $data['state'] ?? ($data['enabled'] ? 'live' : 'development');
        abort_if($state === 'hidden' && !PortalPages::hideable($data['page']), 422, 'The '.$data['page'].' page cannot be hidden.');
        $setting = PageSetting::updateOrCreate(['page' => $data['page']], ['enabled' => $state !== 'development', 'hidden' => $state === 'hidden', 'updated_by' => $request->user()->name]);
        ActivityLog::record($request->user(), ['live' => 'Made a page live', 'development' => 'Set a page to under development', 'hidden' => 'Hid a page'][$state], $data['page']);
        return response()->json(['data' => $this->row($data['page'], $setting)]);
    }

    public function enableAll(Request $request) {
        $count = PageSetting::where(fn($q) => $q->where('enabled', false)->orWhere('hidden', true))->get()->each->update(['enabled' => true, 'hidden' => false, 'updated_by' => $request->user()->name])->count();
        if ($count) ActivityLog::record($request->user(), 'Made every page live', $count.' page(s)');
        return $this->index();
    }
}
