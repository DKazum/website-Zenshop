<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('warranties', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_serial_id')->unique()->constrained('product_serials');
            $table->foreignId('order_id')->constrained('orders');
            $table->string('serial_number', 100)->unique();
            $table->string('customer_phone', 15)->index();
            $table->string('product_name');
            $table->date('activated_at');
            $table->date('expires_at');
            $table->string('status', 50)->default('active');
            $table->json('warranty_history')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('warranties');
    }
};
