<?php
use Illuminate\Support\Facades\Route;

// Serves the built React app (public/spa.html, created by `npm run build:lan`) for every page that is not
// an API / storage / health URL, so the whole portal lives on one address, e.g. http://192.168.1.50
Route::get('/{any?}', function () {
    $spa = public_path('spa.html');
    return is_file($spa)
        ? response()->file($spa, ['Cache-Control' => 'no-cache'])
        : response()->json(['app' => 'Service Request Portal API', 'status' => 'ok', 'hint' => 'Web app not published yet. Run: cd frontend && npm run build:lan']);
})->where('any', '(?!api(/|$)|storage(/|$)|up$).*');
