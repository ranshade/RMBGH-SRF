<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** PPMP (Project Procurement Management Plan): one plan per fiscal year, many line items with a quantity for each month. */
return new class extends Migration {
    public function up(): void {
        Schema::create('ppmp_plans', function (Blueprint $t) {
            $t->id();
            $t->unsignedSmallInteger('fiscal_year')->unique();
            $t->string('office', 120)->default('Information Technology Department');
            $t->string('status', 20)->default('Draft'); // Draft, Submitted, Approved
            $t->string('prepared_by', 120)->nullable();
            $t->string('approved_by', 120)->nullable();
            $t->text('remarks')->nullable();
            $t->timestamps();
        });
        Schema::create('ppmp_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('ppmp_plan_id')->constrained('ppmp_plans')->cascadeOnDelete();
            $t->string('expense_class', 20)->default('MOOE');            // MOOE or Capital Outlay
            $t->string('category', 60)->nullable();
            $t->string('item_name', 160);
            $t->text('specification')->nullable();
            $t->string('unit', 30)->default('piece');
            $t->decimal('unit_cost', 14, 2)->default(0);               // estimated cost per unit
            $t->json('monthly_qty');                                     // 12 whole numbers, January to December
            $t->string('mode', 40)->default('Small Value Procurement');
            $t->text('justification')->nullable();
            $t->string('source', 20)->default('manual');                // manual, inventory, service_request
            $t->json('inventory_asset_ids')->nullable();                // inventory units this purchase replaces
            $t->json('ticket_numbers')->nullable();                     // service requests that need this purchase
            $t->string('procurement_status', 20)->default('Planned');   // Planned, For procurement, Ordered, Delivered, Cancelled
            $t->text('remarks')->nullable();
            $t->timestamps();
            $t->index('ppmp_plan_id');
        });
    }
    public function down(): void {
        Schema::dropIfExists('ppmp_items');
        Schema::dropIfExists('ppmp_plans');
    }
};
