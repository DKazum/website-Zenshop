<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CallLog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CallLogController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $channel = (string) $request->query('channel', 'all');
        $status = (string) $request->query('status', 'all');

        $query = CallLog::query()
            ->with(['customer:id,name,phone,email', 'staff:id,name'])
            ->orderByDesc('updated_at')
            ->orderByDesc('id');

        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function ($sub) use ($escaped): void {
                $sub->where('customer_name', 'like', "%{$escaped}%")
                    ->orWhere('customer_phone', 'like', "%{$escaped}%")
                    ->orWhere('source_url', 'like', "%{$escaped}%");
            });
        }

        if (in_array($channel, ['zalo', 'phone'], true)) {
            $query->where('call_type', $channel);
        }

        if (in_array($status, ['pending', 'completed'], true)) {
            $query->where('status', $status);
        }

        $callLogs = $query->paginate(12)->withQueryString();
        $callLogs->through(fn (CallLog $log): array => [
            'id' => $log->id,
            'customer_id' => $log->customer_id,
            'is_member' => $log->customer_id !== null,
            'customer_name' => $log->customer?->name ?: ($log->customer_name ?: 'Khách vãng lai'),
            'customer_phone' => $log->customer?->phone ?: $log->customer_phone,
            'channel' => $log->call_type,
            'source_url' => $log->source_url ?? '',
            'call_note' => $log->call_note ?? '',
            'status' => $log->status,
            'staff_name' => $log->staff?->name,
            'created_at' => ($log->updated_at ?? $log->created_at)?->format('d/m/Y H:i:s'),
        ]);

        return Inertia::render('Admin/CallLogs/Index', [
            'callLogs' => $callLogs,
            'stats' => [
                'total' => CallLog::count(),
                'zalo' => CallLog::where('call_type', 'zalo')->count(),
                'phone' => CallLog::where('call_type', 'phone')->count(),
                'pending' => CallLog::where('status', 'pending')->count(),
                'completed' => CallLog::where('status', 'completed')->count(),
            ],
            'filters' => [
                'q' => $search,
                'channel' => $channel,
                'status' => $status,
            ],
        ]);
    }

    public function update(Request $request, CallLog $callLog): RedirectResponse
    {
        $validated = $request->validate([
            'call_note' => ['nullable', 'string', 'max:1000'],
            'status' => ['required', 'in:pending,completed'],
        ]);

        $callLog->update([
            'call_note' => trim((string) ($validated['call_note'] ?? '')) ?: null,
            'status' => $validated['status'],
            'staff_id' => $request->user()->id,
        ]);

        return back()->with('success', "Đã cập nhật trạng thái chăm sóc cho {$callLog->customer_name}.");
    }
}
