<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** A page can be Live, Under development (stays in the menu, shows a message) or Hidden (gone from the menu and cannot be opened). */
return new class extends Migration {
    public function up(): void {
        Schema::table('page_settings', function (Blueprint $t) { $t->boolean('hidden')->default(false)->after('enabled'); });
    }
    public function down(): void {
        Schema::table('page_settings', function (Blueprint $t) { $t->dropColumn('hidden'); });
    }
};
