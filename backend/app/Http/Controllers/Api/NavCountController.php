<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\BorrowRequest;
use App\Models\ItemRequest;
use App\Models\ModulePermission;
use App\Models\SystemRequest;
use Illuminate\Http\Request;
/** Requests still waiting for IT, shown as numbers in the sidebar. */
class NavCountController extends Controller {
    public function __invoke(Request $request) {
        $user = $request->user();
        $counts = ['Borrow Requests' => BorrowRequest::where('status', 'Pending')->count()];
        if (ModulePermission::allows($user, 'view', ['Item Requests'])) $counts['Item Requests'] = ItemRequest::where('status', 'Pending')->count();
        if (ModulePermission::allows($user, 'view', ['System Requests'])) $counts['System Requests'] = SystemRequest::whereIn('status', ['Submitted', 'Under review'])->count();
        return response()->json(['data' => $counts]);
    }
}
