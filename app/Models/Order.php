<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_code',
        'user_id',
        'coupon_id',
        'receiver_name',
        'receiver_phone',
        'receiver_email',
        'discount_amount',
        'total_amount',
        'payment_method',
        'payment_status',
        'sepay_trans_id',
        'paid_at',
        'status',
        'cancel_reason',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'discount_amount' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'paid_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function warranties(): HasMany
    {
        return $this->hasMany(Warranty::class);
    }

    /**
     * Exclude temporary unpaid SePay orders from customer purchase history and staff/admin views.
     */
    public function scopeExcludeUnpaidSepay(Builder $query): Builder
    {
        return $query->where(function (Builder $q): void {
            $q->whereNull('payment_method')
                ->orWhere('payment_method', '!=', 'sepay')
                ->orWhere('payment_status', 'paid');
        });
    }
}
