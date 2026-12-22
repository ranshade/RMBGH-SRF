<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Who may open or change the IT Department modules (Asset Management, Preventive Maintenance, PPMP). The Super Admin always can. */
return new class extends Migration {
    public function up(): void {
        Schema::create('module_permissions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $t->string('module', 40);
            $t->string('level', 10); // view or edit. No row = no access.
            $t->string('granted_by', 120)->nullable();
            $t->timestamps();
            $t->unique(['user_id', 'module']);
        });
    }
    public function down(): void { Schema::dropIfExists('module_permissions'); }
};
