<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration {
    public function up(): void {
        Schema::table('users', function (Blueprint $t) {
            $t->string('username', 60)->nullable()->unique()->after('name');
            $t->string('email')->nullable()->change();
            $t->string('password')->nullable()->change();
        });
        // Backfill accounts created before usernames existed.
        DB::table('users')->whereNull('username')->get()->each(function ($u) {
            $base = Str::slug(Str::before($u->email ?? "user{$u->id}", '@'), '');
            $name = $base ?: "user{$u->id}";
            if (DB::table('users')->where('username', $name)->exists()) $name .= $u->id;
            DB::table('users')->where('id', $u->id)->update(['username' => $name]);
        });
    }
    public function down(): void {
        Schema::table('users', function (Blueprint $t) { $t->dropUnique(['username']); $t->dropColumn('username'); });
    }
};
