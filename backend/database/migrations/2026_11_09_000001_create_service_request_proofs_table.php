<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('service_request_proofs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('service_request_id')->constrained()->cascadeOnDelete();
            $t->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $t->string('uploader_name', 120);          // IT employee shown with the photo (the picked name on the shared Super Admin account)
            $t->string('caption', 200)->nullable();
            $t->string('path');
            $t->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('service_request_proofs'); }
};
