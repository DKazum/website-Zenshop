<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Warranty;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WarrantyController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $status = (string) $request->query('status', 'all');

        $query = Warranty::query()
            ->with('order:id,order_code')
            ->latest('id');

        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function ($sub) use ($escaped): void {
                $sub->where('serial_number', 'like', "%{$escaped}%")
                    ->orWhere('customer_phone', 'like', "%{$escaped}%")
                    ->orWhere('product_name', 'like', "%{$escaped}%")
                    ->orWhereHas('order', fn ($oq) => $oq->where('order_code', 'like', "%{$escaped}%"));
            });
        }

        if ($status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        $warranties = $query->paginate(12)->withQueryString();
        $warranties->through(fn (Warranty $w): array => [
            'id' => $w->id,
            'serial_number' => $w->serial_number,
            'product_name' => $w->product_name,
            'customer_phone' => $w->customer_phone,
            'order_code' => $w->order?->order_code ?? '—',
            'activated_at' => $w->activated_at?->format('d/m/Y'),
            'expires_at' => $w->expires_at?->format('d/m/Y'),
            'status' => $w->status,
            'warranty_history' => is_array($w->warranty_history) ? $w->warranty_history : [],
        ]);

        return Inertia::render('Admin/Warranties/Index', [
            'warranties' => $warranties,
            'stats' => [
                'total' => Warranty::count(),
                'active' => Warranty::where('status', 'active')->count(),
                'repairing' => Warranty::where('status', 'repairing')->count(),
                'expired' => Warranty::where('status', 'expired')->count(),
            ],
            'filters' => [
                'q' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function addHistory(Request $request, Warranty $warranty): RedirectResponse
    {
        $validated = $request->validate([
            'date' => ['nullable', 'string', 'max:30'],
            'note' => ['required', 'string', 'max:500'],
            'entry_status' => ['required', 'string', 'max:100'],
            'warranty_status' => ['nullable', 'in:active,repairing,expired'],
        ], [
            'note.required' => 'Vui lòng nhập nội dung tiếp nhận / sửa chữa.',
            'entry_status.required' => 'Vui lòng nhập trạng thái xử lý.',
        ]);

        $history = is_array($warranty->warranty_history) ? $warranty->warranty_history : [];
        $history[] = [
            'date' => trim((string) ($validated['date'] ?? '')) ?: now()->format('d/m/Y'),
            'note' => trim($validated['note']),
            'status' => trim($validated['entry_status']),
        ];

        $warranty->update([
            'warranty_history' => $history,
            'status' => $validated['warranty_status'] ?: $warranty->status,
        ]);

        return back()->with('success', "Đã cập nhật lịch sử bảo hành cho Serial {$warranty->serial_number}.");
    }

    public function updateStatus(Request $request, Warranty $warranty): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:active,repairing,expired'],
        ]);

        $warranty->update(['status' => $validated['status']]);

        return back()->with('success', "Đã đổi trạng thái phiếu bảo hành {$warranty->serial_number}.");
    }
}
