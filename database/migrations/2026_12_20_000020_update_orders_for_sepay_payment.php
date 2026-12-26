<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            if (! Schema::hasColumn('orders', 'sepay_trans_id')) {
                $table->string('sepay_trans_id', 100)->nullable()->after('payment_status');
            }

            if (! Schema::hasColumn('orders', 'paid_at')) {
                $table->dateTime('paid_at')->nullable()->after('payment_status');
            }
        });

        if (Schema::hasColumn('orders', 'momo_trans_id')) {
            DB::table('orders')
                ->whereNotNull('momo_trans_id')
                ->whereNull('sepay_trans_id')
                ->update([
                    'sepay_trans_id' => DB::raw('momo_trans_id'),
                ]);

            Schema::table('orders', function (Blueprint $table) {
                $table->dropColumn('momo_trans_id');
            });
        }

        DB::table('orders')
            ->where('payment_method', 'momo')
            ->update(['payment_method' => 'sepay']);

        DB::table('orders')
            ->where('payment_status', 'paid')
            ->whereNull('paid_at')
            ->update(['paid_at' => DB::raw('updated_at')]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasColumn('orders', 'momo_trans_id')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->string('momo_trans_id', 100)->nullable()->after('payment_status');
            });

            if (Schema::hasColumn('orders', 'sepay_trans_id')) {
                DB::table('orders')
                    ->whereNotNull('sepay_trans_id')
                    ->update(['momo_trans_id' => DB::raw('sepay_trans_id')]);
            }
        }

        Schema::table('orders', function (Blueprint $table) {
            $drop = [];
            if (Schema::hasColumn('orders', 'sepay_trans_id')) {
                $drop[] = 'sepay_trans_id';
            }
            if (Schema::hasColumn('orders', 'paid_at')) {
                $drop[] = 'paid_at';
            }
            if (! empty($drop)) {
                $table->dropColumn($drop);
            }
        });
    }
};
