<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

return new class extends Migration
{
    public function up(): void
    {
        // Every step is guarded because MySQL can't roll back schema changes after a failed run.
        if (! Schema::hasTable('stored_images')) {
            Schema::create('stored_images', function (Blueprint $table) {
                $table->id();
                $table->string('mime_type', 50);
                $table->unsignedInteger('size');
                $table->binary('data');
                $table->timestamps();
            });
        }

        // Laravel's binary() is a 64 KB BLOB on MySQL/MariaDB, too small for photos.
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            DB::statement('ALTER TABLE stored_images MODIFY data MEDIUMBLOB NOT NULL');
        }

        if (! Schema::hasColumn('service_requests', 'screenshot_image_id')) {
            Schema::table('service_requests', function (Blueprint $table) {
                $table->foreignId('screenshot_image_id')->nullable()->constrained('stored_images')->nullOnDelete();
            });
        }

        if (! Schema::hasColumn('service_request_proofs', 'image_id')) {
            Schema::table('service_request_proofs', function (Blueprint $table) {
                $table->foreignId('image_id')->nullable()->constrained('stored_images')->nullOnDelete();
            });
        }

        Schema::table('service_request_proofs', fn (Blueprint $table) => $table->string('path')->nullable()->change());

        $this->importFiles('service_requests', 'screenshot_path', 'screenshot_image_id', 'public');
        $this->importFiles('service_request_proofs', 'path', 'image_id', 'local');
    }

    public function down(): void
    {
        Schema::table('service_requests', fn (Blueprint $table) => $table->dropConstrainedForeignId('screenshot_image_id'));
        Schema::table('service_request_proofs', fn (Blueprint $table) => $table->dropConstrainedForeignId('image_id'));
        Schema::dropIfExists('stored_images');
    }

    // Copies earlier uploads into the database. The files are left on disk so nothing is lost if this fails.
    private function importFiles(string $table, string $pathColumn, string $imageColumn, string $disk): void
    {
        DB::table($table)->whereNotNull($pathColumn)->whereNull($imageColumn)->select('id', $pathColumn)->chunkById(50, function ($rows) use ($table, $pathColumn, $imageColumn, $disk) {
            foreach ($rows as $row) {
                $path = $row->{$pathColumn};

                if (! Storage::disk($disk)->exists($path)) {
                    logger()->warning('Image file missing, not imported.', ['table' => $table, 'id' => $row->id]);
                    continue;
                }

                $contents = Storage::disk($disk)->get($path);
                DB::transaction(function () use ($table, $imageColumn, $row, $contents) {
                    $imageId = DB::table('stored_images')->insertGetId([
                        'mime_type' => (new \finfo(FILEINFO_MIME_TYPE))->buffer($contents),
                        'size' => strlen($contents),
                        'data' => $contents,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                    DB::table($table)->where('id', $row->id)->update([$imageColumn => $imageId]);
                });
            }
        });
    }
};