<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('service_requests', function (Blueprint $t) {
            $t->string('severity', 20)->default('Medium')->after('priority')->index();
            $t->foreignId('reporter_id')->nullable()->after('assigned_to')->constrained('users')->nullOnDelete();
            $t->string('screenshot_path')->nullable()->after('description');
            $t->timestamp('resolved_at')->nullable()->after('status');
        });
    }
    public function down(): void {
        Schema::table('service_requests', function (Blueprint $t) {
            $t->dropForeign(['reporter_id']);
            $t->dropColumn(['severity', 'reporter_id', 'screenshot_path', 'resolved_at']);
        });
    }
};
