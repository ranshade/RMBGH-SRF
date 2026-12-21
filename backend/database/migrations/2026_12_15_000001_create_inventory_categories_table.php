<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Categories shown on the IT Inventory page, including ones that have no units yet. */
return new class extends Migration {
    public function up(): void {
        Schema::create('inventory_categories', function (Blueprint $t) {
            $t->id();
            $t->string('name', 60)->unique();
            $t->timestamps();
        });
        foreach (['PC', 'LAPTOP', 'PRINTER', 'MOUSE', 'KEYBOARD'] as $name) {
            DB::table('inventory_categories')->insert(['name' => $name, 'created_at' => now(), 'updated_at' => now()]);
        }
    }
    public function down(): void { Schema::dropIfExists('inventory_categories'); }
};
