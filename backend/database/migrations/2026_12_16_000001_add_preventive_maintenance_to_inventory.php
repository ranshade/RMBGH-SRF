<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Preventive maintenance (PM) for IT inventory units: a per-unit schedule plus a history of every PM done. */
return new class extends Migration {
    public function up(): void {
        Schema::table('inventory_assets', function (Blueprint $t) {
            $t->unsignedTinyInteger('pm_interval_months')->nullable()->default(6)->after('remarks'); // null = no PM schedule
            $t->date('last_pm_at')->nullable()->after('pm_interval_months');                          // date of the latest PM done
        });
        Schema::create('inventory_pm_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('inventory_asset_id')->constrained('inventory_assets')->cascadeOnDelete();
            $t->date('performed_on');
            $t->string('performed_by', 120);
            $t->string('result', 20)->default('Good'); // Good, Needs repair
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->index(['inventory_asset_id', 'performed_on']);
        });
    }
    public function down(): void {
        Schema::dropIfExists('inventory_pm_logs');
        Schema::table('inventory_assets', function (Blueprint $t) { $t->dropColumn(['pm_interval_months', 'last_pm_at']); });
    }
};
