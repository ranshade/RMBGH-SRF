<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** A department asks for a new item (for example it does not have enough PCs). Approved requests feed the PPMP. */
return new class extends Migration {
    public function up(): void {
        Schema::create('item_requests', function (Blueprint $t) {
            $t->id();
            $t->string('reference', 30)->nullable()->unique();
            $t->foreignId('requester_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('requester_name', 120);
            $t->string('department', 120);
            $t->string('category', 60);                       // an inventory category, or Other
            $t->string('item_name', 160);
            $t->text('specification')->nullable();
            $t->unsignedSmallInteger('quantity');              // asked for
            $t->unsignedSmallInteger('approved_quantity')->nullable();
            $t->unsignedSmallInteger('on_hand')->nullable();   // what the department had in the inventory when it asked
            $t->text('reason');
            $t->string('priority', 10)->default('Normal');     // Low, Normal, High, Urgent
            $t->string('status', 20)->default('Pending');      // Pending, Approved, Rejected, In PPMP, Fulfilled, Cancelled
            $t->string('reviewed_by', 120)->nullable();
            $t->timestamp('reviewed_at')->nullable();
            $t->text('review_note')->nullable();
            $t->unsignedBigInteger('ppmp_item_id')->nullable(); // the PPMP line this request went into
            $t->timestamps();
            $t->index(['status', 'department']);
        });
        Schema::table('ppmp_items', function (Blueprint $t) {
            $t->json('item_request_ids')->nullable()->after('ticket_numbers'); // item requests this PPMP line covers
        });
    }
    public function down(): void {
        Schema::table('ppmp_items', function (Blueprint $t) { $t->dropColumn('item_request_ids'); });
        Schema::dropIfExists('item_requests');
    }
};
