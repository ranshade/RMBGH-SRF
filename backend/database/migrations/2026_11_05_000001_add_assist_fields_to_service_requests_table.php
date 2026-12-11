<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Some databases may already have these from add_troubleshooting_and_assist.
        if (! Schema::hasColumn('service_requests', 'troubleshooting_steps')) {
            Schema::table('service_requests', function (Blueprint $t) {
                // What IT did to fix the issue (shown in the generated report).
                $t->text('troubleshooting_steps')->nullable()->after('description');
            });
        }

        if (! Schema::hasColumn('service_requests', 'assisted_by')) {
            Schema::table('service_requests', function (Blueprint $t) {
                // Optional override of "IT who assisted" (a Super Admin can credit another IT staff member).
                $t->foreignId('assisted_by')->nullable()->after('assigned_to')->constrained('users')->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('service_requests', 'assisted_by')) {
            Schema::table('service_requests', function (Blueprint $t) {
                $t->dropConstrainedForeignId('assisted_by');
            });
        }

        if (Schema::hasColumn('service_requests', 'troubleshooting_steps')) {
            Schema::table('service_requests', function (Blueprint $t) {
                $t->dropColumn('troubleshooting_steps');
            });
        }
    }
};