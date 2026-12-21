<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Status "Unable to complete": the request cannot be finished (broken part, no spare, etc.). The reason is kept with the ticket. */
return new class extends Migration {
    public function up(): void {
        Schema::table('service_requests', function (Blueprint $t) {
            $t->text('unable_reason')->nullable();
            $t->timestamp('unable_at')->nullable();
        });
    }
    public function down(): void {
        Schema::table('service_requests', function (Blueprint $t) { $t->dropColumn(['unable_reason', 'unable_at']); });
    }
};
