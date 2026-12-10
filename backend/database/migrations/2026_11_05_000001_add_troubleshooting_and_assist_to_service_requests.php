<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::table('service_requests', function (Blueprint $t) {
            $t->text('troubleshooting_steps')->nullable()->after('description');
            $t->foreignId('assisted_by')->nullable()->after('assigned_to')->constrained('users')->nullOnDelete(); // IT staff who assisted
            $t->string('assisted_by_name', 160)->nullable()->after('assisted_by'); // kept so reports still show the name if the account is deleted
        });
        // Existing tickets handled by a regular IT Admin: that person is the one who assisted.
        $itAdmins = DB::table('users')->where('role', 'it_admin')->pluck('name', 'id');
        foreach ($itAdmins as $id => $name) {
            DB::table('service_requests')->where('assigned_to', $id)->update(['assisted_by' => $id, 'assisted_by_name' => $name]);
        }
    }
    public function down(): void {
        Schema::table('service_requests', function (Blueprint $t) {
            $t->dropConstrainedForeignId('assisted_by');
            $t->dropColumn(['troubleshooting_steps', 'assisted_by_name']);
        });
    }
};
