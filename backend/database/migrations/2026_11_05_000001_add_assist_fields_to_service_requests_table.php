<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('service_requests', function (Blueprint $t) {
            // What IT did to fix the issue (shown in the generated report).
            $t->text('troubleshooting_steps')->nullable()->after('description');
            // Optional override of "IT who assisted" (a Super Admin can credit another IT staff member).
            $t->foreignId('assisted_by')->nullable()->after('assigned_to')->constrained('users')->nullOnDelete();
        });
    }
    public function down(): void {
        Schema::table('service_requests', function (Blueprint $t) {
            $t->dropForeign(['assisted_by']);
            $t->dropColumn(['troubleshooting_steps', 'assisted_by']);
        });
    }
};
