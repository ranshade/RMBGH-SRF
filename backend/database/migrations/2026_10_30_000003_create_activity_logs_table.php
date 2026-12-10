<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up(): void { Schema::create('activity_logs', function(Blueprint $table) { $table->id(); $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete(); $table->string('user_name',120); $table->string('action',180); $table->string('subject',120)->nullable(); $table->timestamps(); $table->index(['created_at','user_id']); }); }
 public function down(): void { Schema::dropIfExists('activity_logs'); }
};
