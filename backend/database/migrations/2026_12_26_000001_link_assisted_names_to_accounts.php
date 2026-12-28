<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Credits old requests to the IT Admin account with exactly the same name. */
return new class extends Migration {
    public function up(): void {
        foreach (DB::table('users')->where('role', 'it_admin')->get(['id', 'name']) as $u) {
            DB::table('service_requests')->whereNull('assisted_by')->where('assisted_by_name', $u->name)->update(['assisted_by' => $u->id]);
        }
    }
    public function down(): void {}
};
