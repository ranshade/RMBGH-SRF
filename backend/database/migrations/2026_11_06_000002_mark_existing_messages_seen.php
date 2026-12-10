<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    /** Messages sent before 'Seen' existed are treated as already seen, so old requests are not highlighted as new. */
    public function up(): void {
        DB::table('service_request_messages')->whereNull('seen_at')->update(['seen_at' => DB::raw('created_at')]);
    }
    public function down(): void {}
};
