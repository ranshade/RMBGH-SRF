<?php
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Str;

Artisan::command('admin:create {username=superadmin} {--visible : Show the password while typing (use if hidden input does not work in your terminal)}', function (string $username) {
    $username = Str::lower(trim($username));
    $user = User::where('username', $username)->first();
    if ($user && $user->role !== 'it_super_admin') {
        $this->error("'$username' belongs to an end user. Pick another username.");
        return 1;
    }
    if ($user && !$this->confirm("Admin '$username' already exists. Reset the password?")) return 0;

    $visible = (bool) $this->option('visible');
    $prompt = fn (string $label) => $visible ? $this->ask($label) : $this->secret($label);

    $password = (string) $prompt('Password (min 12 characters)');
    if (strlen($password) < 12) { $this->error('Password must be at least 12 characters.'); return 1; }
    if (!$visible && $password !== (string) $prompt('Confirm password')) { $this->error('Passwords do not match.'); return 1; }

    User::updateOrCreate(['username' => $username], [
        'name' => $user?->name ?? $this->ask('Display name', 'IT Superadmin'),
        'password' => $password, // hashed by the model cast
        'role' => 'it_super_admin',
        'department' => 'Information Technology',
    ]);
    $this->info("IT Super Admin '$username' is ready. Sign in with that username and your password.");
})->purpose('Create or reset the IT Super Admin account (password is prompted, never stored in .env)');

Artisan::command('admin:reset-password {username}', function (string $username) {
    $user = User::where('username', Str::lower(trim($username)))->whereIn('role', ['it_admin', 'it_super_admin'])->first();
    if (!$user) { $this->error("No IT Admin / Super Admin with username '$username'."); return 1; }
    $temporary = User::generateTemporaryPassword();
    $user->forceFill(['password' => $temporary, 'must_change_password' => true])->save();
    $user->tokens()->delete();
    \App\Models\ActivityLog::record($user, 'Password reset from the server console', $user->username);
    $this->info("Temporary password for '{$user->username}' ({$user->name}):");
    $this->line("  $temporary");
    $this->newLine();
    $this->line('Sign in with it on the admin login page. You will be asked to choose a new password right away.');
    if (!$user->is_active) $this->warn('Note: this account is deactivated; activate it first from Users.');
})->purpose('Generate a random temporary password for an IT Admin / Super Admin who forgot theirs');
