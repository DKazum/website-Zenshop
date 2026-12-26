<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations safely without losing existing TiDB Cloud data.
     */
    public function up(): void
    {
        Schema::table('call_logs', function (Blueprint $table) {
            $table->string('customer_phone', 15)->nullable()->change();

            if (! Schema::hasColumn('call_logs', 'session_id')) {
                $table->string('session_id', 100)->nullable()->index()->after('staff_id');
            }

            if (! Schema::hasColumn('call_logs', 'source_url')) {
                $table->string('source_url', 500)->nullable()->after('call_type');
            }
        });

        Schema::table('store_info', function (Blueprint $table) {
            if (! Schema::hasColumn('store_info', 'zalo_url')) {
                $table->string('zalo_url', 255)->nullable()->after('email');
            }

            if (! Schema::hasColumn('store_info', 'opening_hours')) {
                $table->string('opening_hours', 150)->nullable()->after('zalo_url');
            }
        });

        DB::table('store_info')
            ->whereNull('zalo_url')
            ->update(['zalo_url' => 'https://zalo.me/0901000001']);

        DB::table('store_info')
            ->whereNull('opening_hours')
            ->update(['opening_hours' => '08:00 - 21:00 (Thứ 2 - Chủ nhật)']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('store_info', function (Blueprint $table) {
            if (Schema::hasColumn('store_info', 'opening_hours')) {
                $table->dropColumn('opening_hours');
            }
            if (Schema::hasColumn('store_info', 'zalo_url')) {
                $table->dropColumn('zalo_url');
            }
        });

        Schema::table('call_logs', function (Blueprint $table) {
            if (Schema::hasColumn('call_logs', 'source_url')) {
                $table->dropColumn('source_url');
            }
            if (Schema::hasColumn('call_logs', 'session_id')) {
                $table->dropColumn('session_id');
            }
        });
    }
};
