<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Every step of a borrow request (approved, released, returned…) keeps who did it and their remarks; notifications can carry remarks too. */
return new class extends Migration {
    public function up(): void {
        Schema::create('borrow_request_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('borrow_request_id')->constrained('borrow_requests')->cascadeOnDelete();
            $t->string('status', 20);                       // Approved, Rejected, Borrowed, Returned, Cancelled
            $t->unsignedBigInteger('actor_id')->nullable();
            $t->string('actor_name', 120);
            $t->text('remarks')->nullable();
            $t->timestamps();
            $t->index('borrow_request_id');
        });
        Schema::table('portal_notifications', function (Blueprint $t) { $t->text('remarks')->nullable()->after('body'); });
    }
    public function down(): void {
        Schema::table('portal_notifications', function (Blueprint $t) { $t->dropColumn('remarks'); });
        Schema::dropIfExists('borrow_request_events');
    }
};
