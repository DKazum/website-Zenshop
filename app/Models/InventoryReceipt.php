<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class InventoryReceipt extends Model
{
    use HasFactory;

    protected $fillable = [
        'receipt_code',
        'warehouse_user_id',
        'total_imported',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'total_imported' => 'integer',
        ];
    }

    public function warehouseUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'warehouse_user_id');
    }

    public function receiptDetails(): HasMany
    {
        return $this->hasMany(ReceiptDetail::class);
    }
}
