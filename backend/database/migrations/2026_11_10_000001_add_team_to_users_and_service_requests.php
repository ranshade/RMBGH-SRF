<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('users', function (Blueprint $t) {
            // Which team a staff account works for: it (Information Technology) or biomed (Bio-Medical).
            $t->string('team', 20)->default('it')->after('role');
        });
        Schema::table('service_requests', function (Blueprint $t) {
            // Which team the employee sent the request to.
            $t->string('team', 20)->default('it')->after('ticket_number')->index();
        });
    }
    public function down(): void {
        Schema::table('service_requests', function (Blueprint $t) { $t->dropIndex(['team']); $t->dropColumn('team'); });
        Schema::table('users', function (Blueprint $t) { $t->dropColumn('team'); });
    }
};
