<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('system_request_files', function (Blueprint $t) {
            $t->id();
            $t->foreignId('system_request_id')->constrained()->cascadeOnDelete();
            $t->string('name', 200);
            $t->unsignedInteger('size');
            $t->binary('data');
            $t->timestamps();
        });
        // binary() is only 64 KB on MySQL/MariaDB.
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) DB::statement('ALTER TABLE system_request_files MODIFY data MEDIUMBLOB NOT NULL');
    }
    public function down(): void { Schema::dropIfExists('system_request_files'); }
};
