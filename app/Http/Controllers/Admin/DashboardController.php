<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\ProductVariant;
use Carbon\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $revenue = (float) Order::query()
            ->where('status', '!=', 'cancelled')
            ->where(function ($q): void {
                $q->where('payment_status', 'paid')
                    ->orWhere('status', 'completed');
            })
            ->sum('total_amount');

        $paidOrdersCount = Order::query()
            ->where('status', '!=', 'cancelled')
            ->where('payment_status', 'paid')
            ->count();

        $pendingDispatchCount = Order::query()
            ->excludeUnpaidSepay()
            ->where('status', 'confirmed')
            ->count();

        $lowStockCount = ProductVariant::query()
            ->where('stock_quantity', '<', 10)
            ->count();

        // Revenue for last 7 days
        $startDate = now()->subDays(6)->startOfDay();
        $recentRevenueOrders = Order::query()
            ->where('status', '!=', 'cancelled')
            ->where(function ($q): void {
                $q->where('payment_status', 'paid')
                    ->orWhere('status', 'completed');
            })
            ->where('created_at', '>=', $startDate)
            ->get(['total_amount', 'created_at']);

        $revenueByDate = $recentRevenueOrders->groupBy(
            fn (Order $order): string => $order->created_at->format('Y-m-d')
        );

        $chartDays = [];
        for ($i = 6; $i >= 0; $i--) {
            /** @var Carbon $day */
            $day = now()->subDays($i);
            $key = $day->format('Y-m-d');
            $dayTotal = (float) ($revenueByDate->get($key)?->sum('total_amount') ?? 0);

            $chartDays[] = [
                'date_key' => $key,
                'label' => $day->format('d/m'),
                'revenue' => $dayTotal,
            ];
        }

        // Operational queue counts (store pickup workflow: pending -> confirmed -> completed / cancelled)
        $queueCounts = [
            'pending' => Order::query()->excludeUnpaidSepay()->where('status', 'pending')->count(),
            'confirmed' => $pendingDispatchCount,
            'completed' => Order::query()->excludeUnpaidSepay()->where('status', 'completed')->count(),
            'cancelled' => Order::query()->excludeUnpaidSepay()->where('status', 'cancelled')->count(),
        ];

        // Confirmed orders ready for serial scan & dispatch
        $confirmedOrders = Order::query()
            ->excludeUnpaidSepay()
            ->with('orderItems')
            ->where('status', 'confirmed')
            ->latest('id')
            ->take(10)
            ->get()
            ->map(fn (Order $order): array => [
                'id' => $order->id,
                'order_code' => $order->order_code,
                'receiver_name' => $order->receiver_name,
                'receiver_phone' => $order->receiver_phone,
                'total_amount' => (float) $order->total_amount,
                'payment_method' => $order->payment_method,
                'payment_status' => $order->payment_status,
                'total_quantity' => (int) $order->orderItems->sum('quantity'),
                'created_at' => $order->created_at?->format('d/m/Y H:i'),
            ])
            ->values();

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'revenue' => $revenue,
                'paid_orders' => $paidOrdersCount,
                'pending_dispatch' => $pendingDispatchCount,
                'low_stock' => $lowStockCount,
            ],
            'chartDays' => $chartDays,
            'queueCounts' => $queueCounts,
            'confirmedOrders' => $confirmedOrders,
        ]);
    }
}
