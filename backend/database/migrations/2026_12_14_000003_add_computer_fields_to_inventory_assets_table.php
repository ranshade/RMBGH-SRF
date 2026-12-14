<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Fields from the IT Department's Excel inventory (grouped by department, one row per unit). */
return new class extends Migration {
    public function up(): void {
        Schema::table('inventory_assets', function (Blueprint $t) {
            $t->string('department', 120)->nullable()->after('id');
            $t->string('os', 80)->nullable();
            $t->string('processor', 120)->nullable();
            $t->string('memory', 40)->nullable();
            $t->string('storage', 60)->nullable();
            $t->unsignedSmallInteger('year')->nullable();
            $t->string('connection', 40)->nullable();      // WiFi / LAN
            $t->string('power_supply', 40)->nullable();    // UPS / None
            $t->string('ups_serial_no', 80)->nullable();
            $t->string('ups_description', 120)->nullable();
            $t->index('department');
        });
    }
    public function down(): void {
        Schema::table('inventory_assets', function (Blueprint $t) {
            $t->dropIndex(['department']);
            $t->dropColumn(['department','os','processor','memory','storage','year','connection','power_supply','ups_serial_no','ups_description']);
        });
    }
};
