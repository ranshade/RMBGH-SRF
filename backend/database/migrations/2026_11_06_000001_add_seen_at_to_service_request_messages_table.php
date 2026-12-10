<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('service_request_messages', function (Blueprint $t) {
            // When the other side opened the chat and saw this message.
            $t->timestamp('seen_at')->nullable()->after('is_internal');
        });
    }
    public function down(): void {
        Schema::table('service_request_messages', function (Blueprint $t) { $t->dropColumn('seen_at'); });
    }
};
