<?php
use App\Models\InventoryCategory;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Desktop, All in One and Monitor become PC. The old value is kept in previous_category so this can be rolled back. */
return new class extends Migration {
    public function up(): void {
        Schema::table('inventory_assets', fn (Blueprint $t) => $t->string('previous_category', 60)->nullable());
        foreach (DB::table('inventory_assets')->distinct()->pluck('category') as $old) {
            if (!preg_match(InventoryCategory::PC_TYPES, trim($old))) continue;
            DB::table('inventory_assets')->where('category', $old)->update(['previous_category' => $old, 'category' => 'PC']);
        }
        foreach (DB::table('inventory_categories')->pluck('name') as $name) {
            if (preg_match(InventoryCategory::PC_TYPES, $name)) DB::table('inventory_categories')->where('name', $name)->delete();
        }
    }
    public function down(): void {
        DB::table('inventory_assets')->whereNotNull('previous_category')->update(['category' => DB::raw('previous_category')]);
        Schema::table('inventory_assets', fn (Blueprint $t) => $t->dropColumn('previous_category'));
    }
};
