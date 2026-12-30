<?php
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ServiceRequestController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\BorrowController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\PpmpController;
use App\Http\Controllers\Api\ItemRequestController;
use App\Http\Controllers\Api\SystemRequestController;
use App\Http\Controllers\Api\PageSettingsController;
use App\Http\Controllers\Api\PermissionController;
use App\Http\Controllers\Api\NavCountController;
use App\Http\Controllers\Api\PresenceController;
use App\Http\Middleware\AuditStaffChanges;
use App\Http\Middleware\EnsureItAdmin;
use App\Http\Middleware\EnsureModuleAccess;
use App\Http\Middleware\EnsurePasswordChanged;
use App\Http\Middleware\EnsureSuperAdmin;
use Illuminate\Support\Facades\Route;

Route::post('/login',[AuthController::class,'login'])->middleware('throttle:15,1');
Route::post('/register',[AuthController::class,'register'])->middleware('throttle:10,1');

Route::middleware(['auth:sanctum', EnsurePasswordChanged::class, AuditStaffChanges::class])->group(function(){
    Route::get('/me',[AuthController::class,'me']);
    Route::post('/logout',[AuthController::class,'logout']);
    Route::post('/change-password',[AuthController::class,'changePassword'])->middleware('throttle:10,1');

    // Employee (and admin) — access to a single report is checked in the controller.
    Route::get('/reports',[ServiceRequestController::class,'mine']);
    Route::get('/reports/{serviceRequest:ticket_number}/attachment',[ServiceRequestController::class,'attachment']);
    Route::get('/reports/{serviceRequest:ticket_number}/proofs/{proof}',[ServiceRequestController::class,'proof']);
    Route::get('/pages',[PageSettingsController::class,'disabled']);
    Route::get('/notifications',[NotificationController::class,'index']);
    Route::post('/notifications/read',[NotificationController::class,'markRead']);
    Route::post('/reports',[ServiceRequestController::class,'store'])->middleware('throttle:20,1');
    Route::get('/reports/{serviceRequest:ticket_number}',[ServiceRequestController::class,'show']);
    Route::post('/reports/{serviceRequest:ticket_number}/messages',[ServiceRequestController::class,'addMessage'])->middleware('throttle:60,1');
    Route::post('/reports/{serviceRequest:ticket_number}/resolve',[ServiceRequestController::class,'resolve']);

    // IT Admin names for the dropdowns.
    Route::get('/it-employees', function (\Illuminate\Http\Request $request) {
        abort_unless(in_array($request->user()->role, ['it_admin', 'it_super_admin'], true), 403);
        return response()->json(['data' => \App\Support\ItEmployees::names()]);
    });

    // Requests for new items (any signed-in user); the IT side reviews them under /admin/item-requests.
    Route::get('/item-requests/options',[ItemRequestController::class,'options']);
    Route::get('/item-requests',[ItemRequestController::class,'mine']);
    Route::post('/item-requests',[ItemRequestController::class,'store'])->middleware('throttle:20,1');
    Route::post('/item-requests/{itemRequest}/cancel',[ItemRequestController::class,'cancel']);

    // System Request Management (BRD form).
    Route::get('/system-requests',[SystemRequestController::class,'index']);
    Route::get('/system-requests/people',[SystemRequestController::class,'people']);
    Route::post('/system-requests',[SystemRequestController::class,'store'])->middleware('throttle:20,1');
    Route::put('/system-requests/{systemRequest}',[SystemRequestController::class,'update']);

    Route::post('/system-requests/{systemRequest}/files',[SystemRequestController::class,'storeFile'])->middleware('throttle:60,1');
    Route::get('/system-requests/{systemRequest}/files/{file}',[SystemRequestController::class,'file']);
    Route::delete('/system-requests/{systemRequest}/files/{file}',[SystemRequestController::class,'destroyFile']);

    // Equipment borrowing (separate from service requests).
    Route::get('/borrow/items',[BorrowController::class,'items']);
    Route::get('/borrow/requests',[BorrowController::class,'mine']);
    Route::post('/borrow/requests',[BorrowController::class,'store'])->middleware('throttle:20,1');
    Route::post('/borrow/requests/{borrowRequest:reference}/cancel',[BorrowController::class,'cancel']);

    // IT staff can manage service requests; only Super Admin can manage accounts/settings.
    Route::middleware([EnsureItAdmin::class])->prefix('admin')->group(function(){
        Route::get('/reports',[ServiceRequestController::class,'index']);
        Route::patch('/reports/{serviceRequest:ticket_number}',[ServiceRequestController::class,'update']);
        Route::post('/reports/{serviceRequest:ticket_number}/proofs',[ServiceRequestController::class,'storeProof'])->middleware('throttle:30,1');
        Route::delete('/reports/{serviceRequest:ticket_number}/proofs/{proof}',[ServiceRequestController::class,'destroyProof']);
        Route::patch('/system-requests/{systemRequest}',[SystemRequestController::class,'review']);
        Route::get('/nav-counts',NavCountController::class);
        Route::post('/presence',[PresenceController::class,'ping']);
        Route::get('/staff',[ServiceRequestController::class,'staff']);
        Route::get('/borrow/requests',[BorrowController::class,'index']);
        Route::patch('/borrow/requests/{borrowRequest:reference}',[BorrowController::class,'transition']);
        Route::get('/borrow/items',[BorrowController::class,'adminItems']);
        Route::post('/borrow/items',[BorrowController::class,'storeItem']);
        Route::patch('/borrow/items/{borrowItem}',[BorrowController::class,'updateItem']);
        Route::delete('/borrow/items/{borrowItem}',[BorrowController::class,'deleteItem']);
    });
    Route::middleware([EnsureSuperAdmin::class])->prefix('admin')->group(function(){
        Route::get('/presence',[PresenceController::class,'index']);
        Route::get('/users',[AdminController::class,'users']);
        Route::post('/users',[AdminController::class,'createUser'])->middleware('throttle:30,1');
        Route::patch('/users/{user}',[AdminController::class,'updateUser']);
        Route::post('/users/{user}/reset-password',[AdminController::class,'resetPassword'])->middleware('throttle:20,1');
        Route::delete('/users/{user}',[AdminController::class,'deleteUser']);
        Route::get('/activity-logs',[AdminController::class,'activityLogs']);
        Route::get('/settings',[AdminController::class,'settings']);
        // IT Department's own assets — Super Admin only.
        Route::get('/pages',[PageSettingsController::class,'index']);
        Route::patch('/pages',[PageSettingsController::class,'update']);
        Route::post('/pages/enable-all',[PageSettingsController::class,'enableAll']);
        Route::get('/permissions',[PermissionController::class,'index']);
        Route::put('/permissions',[PermissionController::class,'update']);
    });
    // Asset Management, Preventive Maintenance and PPMP: the Super Admin, plus IT Admins the Super Admin gave access in Settings.
    // Viewing needs "view" or "edit"; every change needs "edit". Several modules listed = any of them is enough.
    Route::middleware([EnsureItAdmin::class])->prefix('admin')->group(function(){
        $mod = fn(string $level, string ...$modules) => EnsureModuleAccess::class.':'.implode(',', [$level, ...$modules]);
        $AM = 'Asset Management'; $PM = 'Preventive Maintenance'; $PP = 'PPMP';

        Route::middleware($mod('view', $AM, $PM, $PP))->group(function(){ // the unit list also feeds the PM and PPMP pages
            Route::get('/inventory',[InventoryController::class,'index']);
            Route::get('/inventory/categories',[InventoryController::class,'categories']);
        });
        Route::middleware($mod('edit', $AM))->group(function(){
            Route::post('/inventory/categories',[InventoryController::class,'storeCategory'])->middleware('throttle:20,1');
            Route::post('/inventory',[InventoryController::class,'store'])->middleware('throttle:60,1');
            Route::post('/inventory/import',[InventoryController::class,'import'])->middleware('throttle:20,1');
            Route::post('/inventory/bulk-delete',[InventoryController::class,'bulkDelete'])->middleware('throttle:20,1');
            Route::patch('/inventory/{inventoryAsset}',[InventoryController::class,'update']);
            Route::delete('/inventory/{inventoryAsset}',[InventoryController::class,'destroy']);
        });
        Route::middleware($mod('view', $PM, $AM))->group(function(){
            Route::get('/inventory/pm/reports',[InventoryController::class,'pmReports']);
            Route::get('/inventory/pm/{inventoryPmLog}',[InventoryController::class,'pmReport']);
            Route::get('/inventory/{inventoryAsset}/pm',[InventoryController::class,'pmLogs']);
        });
        Route::middleware($mod('edit', $PM))->group(function(){
            Route::post('/inventory/pm/bulk',[InventoryController::class,'bulkLogPm'])->middleware('throttle:20,1');
            Route::delete('/inventory/pm/{inventoryPmLog}',[InventoryController::class,'destroyPmLog']);
            Route::post('/inventory/{inventoryAsset}/pm',[InventoryController::class,'logPm'])->middleware('throttle:60,1');
        });
        Route::middleware($mod('view', 'Item Requests', $PP))->group(function(){ // the PPMP also reads the approved requests
            Route::get('/item-requests',[ItemRequestController::class,'index']);
        });
        Route::middleware($mod('edit', 'Item Requests'))->group(function(){
            Route::patch('/item-requests/{itemRequest}',[ItemRequestController::class,'review']);
        });
        Route::middleware($mod('view', $PP))->group(function(){
            Route::get('/ppmp/plans',[PpmpController::class,'plans']);
            Route::get('/ppmp/plans/{ppmpPlan}/items',[PpmpController::class,'items']);
        });
        Route::middleware($mod('edit', $PP))->group(function(){
            Route::post('/ppmp/plans',[PpmpController::class,'storePlan'])->middleware('throttle:20,1');
            Route::patch('/ppmp/plans/{ppmpPlan}',[PpmpController::class,'updatePlan']);
            Route::delete('/ppmp/plans/{ppmpPlan}',[PpmpController::class,'destroyPlan']);
            Route::post('/ppmp/plans/{ppmpPlan}/items',[PpmpController::class,'storeItem'])->middleware('throttle:60,1');
            Route::patch('/ppmp/items/{ppmpItem}',[PpmpController::class,'updateItem']);
            Route::delete('/ppmp/items/{ppmpItem}',[PpmpController::class,'destroyItem']);
        });
    });
});
