<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Digital version of the paper "Preventive Maintenance Report" (QCG.RMBGH.HOP.F.02). */
return new class extends Migration {
    public function up(): void {
        Schema::table('inventory_pm_logs', function (Blueprint $t) {
            $t->string('reference_no', 40)->nullable()->unique();
            $t->date('next_pm_date')->nullable();      // "Next PMS date" printed on the report
            $t->json('snapshot')->nullable();          // equipment identification exactly as printed (equipment, manufacturer, brand/model, GSD no., asset no., department, serial no.)
            $t->json('checklist')->nullable();         // [{item, result: Pass|Fail|N/A, remarks}]
            $t->string('noted_by', 120)->nullable();   // department head / end-user
            $t->mediumText('serviced_signature')->nullable(); // PNG data URL drawn on screen
            $t->mediumText('noted_signature')->nullable();
        });
        Schema::table('inventory_assets', function (Blueprint $t) {
            $t->date('next_pm_due_on')->nullable()->after('last_pm_at'); // set when a report has its own "next PMS date"; otherwise last PM + interval
        });
    }
    public function down(): void {
        Schema::table('inventory_assets', function (Blueprint $t) { $t->dropColumn('next_pm_due_on'); });
        Schema::table('inventory_pm_logs', function (Blueprint $t) {
            $t->dropUnique(['reference_no']);
            $t->dropColumn(['reference_no','next_pm_date','snapshot','checklist','noted_by','serviced_signature','noted_signature']);
        });
    }
};
