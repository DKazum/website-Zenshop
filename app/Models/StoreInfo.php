<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StoreInfo extends Model
{
    use HasFactory;

    protected $table = 'store_info';

    protected $fillable = [
        'company_name',
        'business_license',
        'issue_date',
        'address',
        'phone',
        'zalo_phone',
        'email',
        'zalo_url',
        'opening_hours',
    ];

    protected function casts(): array
    {
        return [
            'issue_date' => 'date',
        ];
    }

    /**
     * Normalize a Zalo phone string to digits only (converts leading +84 to 0, strips all non-digits).
     */
    public static function normalizeZaloPhone(?string $raw): string
    {
        $trimmed = trim((string) $raw);
        $withZeroPrefix = preg_replace('/^\+84/', '0', $trimmed) ?? $trimmed;

        return preg_replace('/\D+/', '', $withZeroPrefix) ?? '';
    }
}
