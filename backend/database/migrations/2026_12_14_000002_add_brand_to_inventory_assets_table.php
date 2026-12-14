<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Brand becomes its own field (so it can be a dropdown); brand_model now holds just the model. */
return new class extends Migration {
    public function up(): void {
        Schema::table('inventory_assets', function (Blueprint $t) { $t->string('brand', 80)->nullable()->after('category'); $t->index('brand'); });
    }
    public function down(): void {
        Schema::table('inventory_assets', function (Blueprint $t) { $t->dropIndex(['brand']); $t->dropColumn('brand'); });
    }
};
