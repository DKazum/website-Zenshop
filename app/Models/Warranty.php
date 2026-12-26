<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Warranty extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_serial_id',
        'order_id',
        'serial_number',
        'customer_phone',
        'product_name',
        'activated_at',
        'expires_at',
        'status',
        'warranty_history',
    ];

    protected function casts(): array
    {
        return [
            'activated_at' => 'date',
            'expires_at' => 'date',
            'warranty_history' => 'array',
        ];
    }

    public function productSerial(): BelongsTo
    {
        return $this->belongsTo(ProductSerial::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
