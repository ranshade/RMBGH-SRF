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
    private function row(string $page, ?PageSetting $s): array {
        $meta = PortalPages::LIST[$page];
        return ['key'=>$page,'audience'=>$meta['audience'],'description'=>$meta['description'],'enabled'=>$s ? $s->enabled : true,
            'updated_by'=>$s && !$s->enabled ? $s->updated_by : null,'updated_at'=>$s && !$s->enabled ? $s->updated_at?->toIso8601String() : null];
    }

    /** Any signed-in user: which pages are currently turned off. */
    public function disabled(Request $request) {
        return response()->json([
            'data' => PageSetting::where('enabled', false)->whereIn('page', PortalPages::keys())->pluck('page')->values(),
            'permissions' => ModulePermission::mapFor($request->user()), // so a change in Settings shows up without signing in again
        ]);
    }

    /** Super Admin: every switchable page with its state. */
    public function index() {
        $settings = PageSetting::all()->keyBy('page');
        return response()->json(['data' => collect(PortalPages::keys())->map(fn($p) => $this->row($p, $settings->get($p)))->values()]);
    }

    public function update(Request $request) {
        $data = $request->validate(['page' => ['required', Rule::in(PortalPages::keys())], 'enabled' => ['required', 'boolean']]);
        $setting = PageSetting::updateOrCreate(['page' => $data['page']], ['enabled' => $data['enabled'], 'updated_by' => $request->user()->name]);
        ActivityLog::record($request->user(), $data['enabled'] ? 'Turned a page on' : 'Turned a page off (under development)', $data['page']);
        return response()->json(['data' => $this->row($data['page'], $setting)]);
    }

    public function enableAll(Request $request) {
        $count = PageSetting::where('enabled', false)->update(['enabled' => true, 'updated_by' => $request->user()->name]);
        if ($count) ActivityLog::record($request->user(), 'Turned every page back on', $count.' page(s)');
        return $this->index();
    }
}
