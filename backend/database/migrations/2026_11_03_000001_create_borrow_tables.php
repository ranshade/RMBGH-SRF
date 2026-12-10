<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('borrow_items', function (Blueprint $t) {
            $t->id();
            $t->string('name', 120);
            $t->string('category', 60);
            $t->string('asset_tag', 60)->nullable()->unique();
            $t->text('description')->nullable();
            $t->unsignedInteger('quantity')->default(1);
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });
        Schema::create('borrow_requests', function (Blueprint $t) {
            $t->id();
            $t->string('reference', 32)->unique();
            $t->foreignId('borrow_item_id')->constrained('borrow_items')->restrictOnDelete();
            $t->foreignId('borrower_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('borrower_name', 160);
            $t->string('department', 120)->nullable();
            $t->unsignedInteger('quantity')->default(1);
            $t->text('purpose');
            $t->date('date_needed');
            $t->date('expected_return_date');
            $t->string('status', 20)->default('Pending'); // Pending, Approved, Borrowed, Returned, Rejected, Cancelled
            $t->text('remarks')->nullable();
            $t->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('approved_at')->nullable();
            $t->timestamp('borrowed_at')->nullable();
            $t->timestamp('returned_at')->nullable();
            $t->timestamps();
            $t->index(['borrower_id', 'status']);
            $t->index(['status', 'expected_return_date']);
        });
    }
    public function down(): void { Schema::dropIfExists('borrow_requests'); Schema::dropIfExists('borrow_items'); }
};
