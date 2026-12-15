<?php
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ServiceRequestController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\BorrowController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Middleware\EnsureItAdmin;
use App\Http\Middleware\EnsurePasswordChanged;
use App\Http\Middleware\EnsureSuperAdmin;
use Illuminate\Support\Facades\Route;

Route::post('/login',[AuthController::class,'login'])->middleware('throttle:15,1');
Route::post('/register',[AuthController::class,'register'])->middleware('throttle:10,1');

Route::middleware(['auth:sanctum', EnsurePasswordChanged::class])->group(function(){
    Route::get('/me',[AuthController::class,'me']);
    Route::post('/logout',[AuthController::class,'logout']);
    Route::post('/change-password',[AuthController::class,'changePassword'])->middleware('throttle:10,1');

    // Employee (and admin) — access to a single report is checked in the controller.
    Route::get('/reports',[ServiceRequestController::class,'mine']);
    Route::get('/reports/{serviceRequest:ticket_number}/attachment',[ServiceRequestController::class,'attachment']);
    Route::get('/reports/{serviceRequest:ticket_number}/proofs/{proof}',[ServiceRequestController::class,'proof']);
    Route::get('/notifications',[NotificationController::class,'index']);
    Route::post('/notifications/read',[NotificationController::class,'markRead']);
    Route::post('/reports',[ServiceRequestController::class,'store'])->middleware('throttle:20,1');
    Route::get('/reports/{serviceRequest:ticket_number}',[ServiceRequestController::class,'show']);
    Route::post('/reports/{serviceRequest:ticket_number}/messages',[ServiceRequestController::class,'addMessage'])->middleware('throttle:60,1');
    Route::post('/reports/{serviceRequest:ticket_number}/resolve',[ServiceRequestController::class,'resolve']);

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
        Route::get('/staff',[ServiceRequestController::class,'staff']);
        Route::get('/borrow/requests',[BorrowController::class,'index']);
        Route::patch('/borrow/requests/{borrowRequest:reference}',[BorrowController::class,'transition']);
        Route::get('/borrow/items',[BorrowController::class,'adminItems']);
        Route::post('/borrow/items',[BorrowController::class,'storeItem']);
        Route::patch('/borrow/items/{borrowItem}',[BorrowController::class,'updateItem']);
        Route::delete('/borrow/items/{borrowItem}',[BorrowController::class,'deleteItem']);
    });
    Route::middleware([EnsureSuperAdmin::class])->prefix('admin')->group(function(){
        Route::get('/users',[AdminController::class,'users']);
        Route::post('/users',[AdminController::class,'createUser'])->middleware('throttle:30,1');
        Route::patch('/users/{user}',[AdminController::class,'updateUser']);
        Route::post('/users/{user}/reset-password',[AdminController::class,'resetPassword'])->middleware('throttle:20,1');
        Route::delete('/users/{user}',[AdminController::class,'deleteUser']);
        Route::get('/activity-logs',[AdminController::class,'activityLogs']);
        Route::get('/settings',[AdminController::class,'settings']);
        // IT Department's own assets — Super Admin only.
        Route::get('/inventory',[InventoryController::class,'index']);
        Route::post('/inventory',[InventoryController::class,'store'])->middleware('throttle:60,1');
        Route::post('/inventory/import',[InventoryController::class,'import'])->middleware('throttle:20,1');
        Route::post('/inventory/bulk-delete',[InventoryController::class,'bulkDelete'])->middleware('throttle:20,1');
        Route::patch('/inventory/{inventoryAsset}',[InventoryController::class,'update']);
        Route::delete('/inventory/{inventoryAsset}',[InventoryController::class,'destroy']);
    });
});
