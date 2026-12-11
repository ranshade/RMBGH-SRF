<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (! Schema::hasColumn('service_requests', 'assisted_by_name')) {
            Schema::table('service_requests', function (Blueprint $t) {
                // IT employee (picked while using the shared Super Admin account) credited in the generated report.
                $t->string('assisted_by_name', 120)->nullable()->after('assisted_by');
            });
        }
    }

    // add_troubleshooting_and_assist drops this column on rollback.
    public function down(): void {}
};