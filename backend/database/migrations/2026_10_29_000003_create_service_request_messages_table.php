<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void {Schema::create('service_request_messages',function(Blueprint $t){$t->id();$t->foreignId('service_request_id')->constrained('service_requests')->cascadeOnDelete();$t->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();$t->string('sender_name',120);$t->string('sender_role',30);$t->text('message');$t->boolean('is_internal')->default(false);$t->timestamps();$t->index(['service_request_id','created_at']);});}
 public function down():void {Schema::dropIfExists('service_request_messages');}
};
