<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void {Schema::create('service_requests',function(Blueprint $t){$t->id();$t->string('ticket_number',32)->unique();$t->string('requester_name',120);$t->string('department',120);$t->string('title',180);$t->string('category',50);$t->string('priority',20)->default('Normal');$t->text('description');$t->string('status',30)->default('Open')->index();$t->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();$t->timestamps();$t->index(['department','created_at']);});}
 public function down():void {Schema::dropIfExists('service_requests');}
};
