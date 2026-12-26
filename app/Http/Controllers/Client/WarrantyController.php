<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Warranty;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WarrantyController extends Controller
{
    public function index(Request $request): Response
    {
        $rawQuery = trim((string) $request->query('q', ''));
        $normalizedPhone = preg_replace('/\s+/', '', $rawQuery) ?? $rawQuery;
        $searched = $rawQuery !== '';
        $warranties = [];

        if ($searched) {
            $records = Warranty::query()
                ->with(['order:id,order_code,created_at', 'productSerial:id,serial_number,status'])
                ->where(function ($q) use ($rawQuery, $normalizedPhone): void {
                    $q->where('serial_number', $rawQuery)
                        ->orWhere('customer_phone', $rawQuery)
                        ->orWhere('customer_phone', $normalizedPhone);
                })
                ->latest('id')
                ->get();

            $warranties = $records->map(function (Warranty $warranty): array {
                $isExpired = $warranty->status === 'expired'
                    || ($warranty->expires_at && $warranty->expires_at->isPast());

                return [
                    'id' => $warranty->id,
                    'product_name' => $warranty->product_name,
                    'serial_number' => $warranty->serial_number,
                    'customer_phone' => $warranty->customer_phone,
                    'order_code' => $warranty->order?->order_code ?? '—',
                    'activated_at' => $warranty->activated_at?->format('d/m/Y'),
                    'expires_at' => $warranty->expires_at?->format('d/m/Y'),
                    'status' => $warranty->status,
                    'is_expired' => $isExpired,
                    'warranty_history' => is_array($warranty->warranty_history)
                        ? $warranty->warranty_history
                        : [],
                ];
            })->values()->all();
        }

        return Inertia::render('Client/Warranty/Index', [
            'query' => $rawQuery,
            'searched' => $searched,
            'warranties' => $warranties,
        ]);
    }
}
