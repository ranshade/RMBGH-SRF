Laravel API backend. See `../README.md` for setup with XAMPP, Composer, MySQL, and the Vite frontend.

## Account access management update

Run `php artisan migrate` after updating this project. The new migration adds the `is_active` flag used by the Users page. Deactivated accounts are blocked from signing in. The admin API also supports permanent account deletion and prevents deleting/deactivating the last active Super Admin.
