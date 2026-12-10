<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('service_requests', function (Blueprint $t) {
            // Bio-Medical work order details (used by the Corrective Maintenance Summary report).
            $t->string('work_order_no', 20)->nullable()->unique()->after('ticket_number');
            $t->string('equipment_name', 120)->nullable();
            $t->string('brand_model', 120)->nullable();
            $t->string('serial_no', 80)->nullable();
            $t->string('asset_no', 80)->nullable();
            $t->string('property_gsd_no', 80)->nullable();
            $t->text('findings')->nullable();
            $t->text('corrective_action')->nullable();
            $t->text('recommendation')->nullable();
            $t->string('equipment_status', 40)->nullable();
        });
    }
    public function down(): void {
        Schema::table('service_requests', function (Blueprint $t) {
            $t->dropUnique(['work_order_no']);
            $t->dropColumn(['work_order_no','equipment_name','brand_model','serial_no','asset_no','property_gsd_no','findings','corrective_action','recommendation','equipment_status']);
        });
    }
};
