<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (! Schema::hasColumn('service_requests', 'assisted_by_name')) {
            Schema::table('service_requests', function (Blueprint $t) {
                // Kept so reports still show the name if the account is deleted.
                $t->string('assisted_by_name', 160)->nullable()->after('assisted_by');
            });
        }

        $itAdmins = DB::table('users')->where('role', 'it_admin')->pluck('name', 'id');

        foreach ($itAdmins as $id => $name) {
            // Don't overwrite tickets already credited to someone else.
            DB::table('service_requests')
                ->where('assigned_to', $id)
                ->whereNull('assisted_by')
                ->whereNull('assisted_by_name')
                ->update(['assisted_by' => $id]);

            DB::table('service_requests')
                ->where('assisted_by', $id)
                ->whereNull('assisted_by_name')
                ->update(['assisted_by_name' => $name]);
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('service_requests', 'assisted_by_name')) {
            Schema::table('service_requests', function (Blueprint $t) {
                $t->dropColumn('assisted_by_name');
            });
        }
    }
};