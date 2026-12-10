<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::table('portal_notifications', function (Blueprint $t) {
            $t->unsignedBigInteger('service_request_id')->nullable()->change();
            $t->foreignId('borrow_request_id')->nullable()->after('service_request_id')->constrained('borrow_requests')->cascadeOnDelete();
        });
    }
    public function down(): void {
        Schema::table('portal_notifications', function (Blueprint $t) {
            $t->dropConstrainedForeignId('borrow_request_id');
        });
    }
};
