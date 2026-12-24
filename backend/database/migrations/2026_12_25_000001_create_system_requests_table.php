<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('system_requests', function (Blueprint $t) {
            $t->id();
            $t->string('reference', 30)->nullable()->unique();
            $t->foreignId('requester_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('department', 120);
            $t->string('title', 200);
            $t->string('status', 30)->default('Submitted');
            $t->json('data');
            $t->json('it')->nullable();
            $t->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('system_requests'); }
};
