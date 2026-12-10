<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('service_requests', function (Blueprint $t) {
            // IT employee (picked while using the shared Super Admin account) credited in the generated report.
            $t->string('assisted_by_name', 120)->nullable()->after('assisted_by');
        });
    }
    public function down(): void {
        Schema::table('service_requests', function (Blueprint $t) { $t->dropColumn('assisted_by_name'); });
    }
};
