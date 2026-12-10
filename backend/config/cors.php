<?php
// FRONTEND_URL may hold several origins separated by commas, e.g. "http://localhost:5173,http://192.168.4.46:5173".
// (Not needed when the frontend uses the Vite proxy or is served by Laravel — those are same-origin.)
return [
    'paths'=>['api/*','sanctum/csrf-cookie'],
    'allowed_methods'=>['*'],
    'allowed_origins'=>array_values(array_filter(array_map('trim', explode(',', env('FRONTEND_URL','http://localhost:5173'))))),
    // Local/dev only: accept any private-LAN address so a changing DHCP IP never breaks the portal.
    'allowed_origins_patterns'=>env('APP_ENV') === 'local'
        ? ['#^http://(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$#']
        : [],
    'allowed_headers'=>['*'],
    'exposed_headers'=>[],
    'max_age'=>0,
    'supports_credentials'=>false,
];
