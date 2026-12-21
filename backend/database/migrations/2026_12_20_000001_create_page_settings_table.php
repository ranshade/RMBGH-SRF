<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Page activation: a page the Super Admin turned off shows "Page Under Development" to everyone else. A page with no row is live. */
return new class extends Migration {
    public function up(): void {
        Schema::create('page_settings', function (Blueprint $t) {
            $t->id();
            $t->string('page', 60)->unique();
            $t->boolean('enabled')->default(true);
            $t->string('updated_by', 120)->nullable();
            $t->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('page_settings'); }
};
