<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** IT Department's own assets (Super Admin only). Separate from borrow_items, which are lendable to employees. */
return new class extends Migration {
    public function up(): void {
        Schema::create('inventory_assets', function (Blueprint $t) {
            $t->id();
            $t->string('name', 120);
            $t->string('category', 60);
            $t->string('brand_model', 120)->nullable();
            $t->string('serial_no', 80)->nullable();
            $t->string('asset_tag', 60)->nullable()->unique();
            $t->unsignedInteger('quantity')->default(1);
            $t->string('status', 20)->default('In use'); // In use, In storage, Under repair, Defective, Disposed
            $t->string('location', 120)->nullable();     // where it is kept / installed
            $t->string('assigned_to', 120)->nullable();  // IT staff or area holding it
            $t->date('date_acquired')->nullable();
            $t->text('remarks')->nullable();
            $t->timestamps();
            $t->index(['category', 'name']);
            $t->index('status');
        });
    }
    public function down(): void { Schema::dropIfExists('inventory_assets'); }
};
