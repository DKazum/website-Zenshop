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
        Schema::table('store_info', function (Blueprint $table) {
            if (! Schema::hasColumn('store_info', 'zalo_phone')) {
                $table->string('zalo_phone', 20)->nullable()->after('phone');
            }
        });

        $rows = DB::table('store_info')->get(['id', 'phone', 'zalo_phone', 'zalo_url']);
        foreach ($rows as $row) {
            $existingZaloPhone = preg_replace('/[\s.\-]+/', '', trim((string) ($row->zalo_phone ?? ''))) ?? '';
            if ($existingZaloPhone !== '') {
                continue;
            }

            $fromUrl = '';
            if (! empty($row->zalo_url) && preg_match('/zalo\.me\/([0-9+.\-\s]+)/i', (string) $row->zalo_url, $m)) {
                $fromUrl = preg_replace('/^\+84/', '0', preg_replace('/[\s.\-]+/', '', $m[1]) ?? '') ?? '';
                $fromUrl = preg_replace('/[^0-9]/', '', $fromUrl) ?? '';
            }

            $fallbackPhone = preg_replace('/[^0-9]/', '', (string) ($row->phone ?? '')) ?? '';
            $resolved = $fromUrl !== ''
                ? $fromUrl
                : ((strlen($fallbackPhone) >= 10 && str_starts_with($fallbackPhone, '0')) ? $fallbackPhone : '0901000001');

            DB::table('store_info')
                ->where('id', $row->id)
                ->update([
                    'zalo_phone' => $resolved,
                    'zalo_url' => 'https://zalo.me/'.$resolved,
                ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('store_info', function (Blueprint $table) {
            if (Schema::hasColumn('store_info', 'zalo_phone')) {
                $table->dropColumn('zalo_phone');
            }
        });
    }
};
