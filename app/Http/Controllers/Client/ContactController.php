<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\CallLog;
use App\Models\StoreInfo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class ContactController extends Controller
{
    public const COOLDOWN_MINUTES = 10;

    /**
     * Internal staff roles whose clicks must never be logged in Customer Contact History.
     *
     * @var array<int, string>
     */
    private const INTERNAL_STAFF_ROLES = ['admin', 'sales', 'warehouse'];

    /**
     * Track customer contact action (direct tel: call or Zalo "Nhắn tin" click).
     * - Skips internal staff accounts (admin, sales, warehouse).
     * - Deduplicates within a 10-minute cooldown if a 'pending' (Chờ chăm sóc) log
     *   already exists for the same customer (user_id / phone / session_id) + channel,
     *   updating source_url & updated_at instead of inserting a duplicate row.
     */
    public function track(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'channel' => ['required', 'string', 'in:zalo,phone'],
            'source_url' => ['nullable', 'string', 'max:500'],
        ]);

        $user = Auth::check() ? $request->user() : null;

        if ($user && in_array($user->role, self::INTERNAL_STAFF_ROLES, true)) {
            return response()->json([
                'tracked' => false,
                'reason' => 'internal_staff',
            ], 200);
        }

        $channel = $validated['channel'];
        $rawSource = trim((string) ($validated['source_url'] ?? ''));
        if ($rawSource === '') {
            $rawSource = trim((string) $request->headers->get('referer', '/'));
        }
        $sourceUrl = Str::limit($rawSource !== '' ? $rawSource : '/', 495, '');

        $sessionId = trim((string) $request->session()->getId());
        $userId = $user ? (int) $user->id : null;
        $userPhone = $user ? (trim((string) ($user->phone ?? '')) ?: null) : null;
        $customerName = $user ? $user->name : 'Khách vãng lai';

        $hasIdentity = $userId !== null || $userPhone !== null || $sessionId !== '';

        return DB::transaction(function () use (
            $hasIdentity,
            $userId,
            $userPhone,
            $sessionId,
            $customerName,
            $channel,
            $sourceUrl
        ): JsonResponse {
            if ($hasIdentity) {
                $cutoff = now()->subMinutes(self::COOLDOWN_MINUTES);

                $existingPending = CallLog::query()
                    ->where('call_type', $channel)
                    ->where('status', 'pending')
                    ->where(function ($timeQuery) use ($cutoff): void {
                        $timeQuery->where('updated_at', '>=', $cutoff)
                            ->orWhere('created_at', '>=', $cutoff);
                    })
                    ->where(function ($identityQuery) use ($userId, $userPhone, $sessionId): void {
                        if ($userId !== null) {
                            $identityQuery->orWhere('customer_id', $userId);
                        }

                        if ($userPhone !== null) {
                            $identityQuery->orWhere('customer_phone', $userPhone);
                        }

                        if ($sessionId !== '') {
                            $identityQuery->orWhere(function ($sessionSub) use ($sessionId, $userId): void {
                                $sessionSub->where('session_id', $sessionId);
                                if ($userId !== null) {
                                    $sessionSub->where(function ($q) use ($userId): void {
                                        $q->whereNull('customer_id')
                                            ->orWhere('customer_id', $userId);
                                    });
                                } else {
                                    $sessionSub->whereNull('customer_id');
                                }
                            });
                        }
                    })
                    ->orderByDesc('updated_at')
                    ->orderByDesc('id')
                    ->lockForUpdate()
                    ->first();

                if ($existingPending) {
                    $updates = [
                        'source_url' => $sourceUrl,
                        'updated_at' => now(),
                    ];

                    if ($userId !== null && $existingPending->customer_id === null) {
                        $updates['customer_id'] = $userId;
                        $updates['customer_name'] = $customerName;
                        $updates['customer_phone'] = $userPhone;
                    }

                    if ($sessionId !== '' && empty($existingPending->session_id)) {
                        $updates['session_id'] = $sessionId;
                    }

                    $existingPending->forceFill($updates)->save();

                    return response()->json([
                        'tracked' => true,
                        'deduplicated' => true,
                        'id' => $existingPending->id,
                    ], 200);
                }
            }

            $log = CallLog::create([
                'customer_id' => $userId,
                'staff_id' => null,
                'session_id' => $sessionId !== '' ? $sessionId : null,
                'customer_name' => $customerName,
                'customer_phone' => $userPhone,
                'call_type' => $channel,
                'source_url' => $sourceUrl,
                'call_note' => null,
                'status' => 'pending',
            ]);

            return response()->json([
                'tracked' => true,
                'deduplicated' => false,
                'id' => $log->id,
            ], 201);
        });
    }

    /**
     * Intermediate Zalo OA landing page (/lien-he/zalo).
     * Builds ONLY ONE $zaloUrl directly from store_info.zalo_phone (no hotline / hardcoded fallback).
     */
    public function zalo(Request $request): SymfonyResponse
    {
        $store = StoreInfo::query()->orderBy('id')->first();

        $zaloPhone = preg_replace('/\D+/', '', (string) ($store?->zalo_phone ?? '')) ?? '';
        $zaloUrl = $zaloPhone !== '' ? 'https://zalo.me/'.$zaloPhone : '';
        $sourceUrl = $this->resolveZaloSourceUrl($request);

        Log::info('ContactController@zalo rendered', [
            'zalo_phone' => $zaloPhone,
            'zalo_url' => $zaloUrl,
        ]);

        return Inertia::render('Client/Contact/Zalo', [
            'zaloPhone' => $zaloPhone,
            'zaloUrl' => $zaloUrl,
            'sourceUrl' => $sourceUrl,
            'contactInfo' => $this->buildContactInfo($request, $store, $zaloPhone, $zaloUrl),
        ])->toResponse($request)->withHeaders([
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
            'Pragma' => 'no-cache',
        ]);
    }

    /**
     * Intermediate Phone dialer landing page (/lien-he/goi-dien).
     */
    public function phone(Request $request): Response
    {
        $store = StoreInfo::query()->orderBy('id')->first();
        $zaloPhone = preg_replace('/\D+/', '', (string) ($store?->zalo_phone ?? '')) ?? '';
        $zaloUrl = $zaloPhone !== '' ? 'https://zalo.me/'.$zaloPhone : '';

        return Inertia::render('Client/Contact/Phone', [
            'contactInfo' => $this->buildContactInfo($request, $store, $zaloPhone, $zaloUrl),
        ]);
    }

    private function resolveZaloSourceUrl(Request $request): string
    {
        $fromQuery = trim((string) $request->query('from', ''));
        if ($fromQuery !== '' && ! str_contains($fromQuery, '/lien-he/zalo')) {
            return Str::limit($fromQuery, 495, '');
        }

        $referer = trim((string) $request->headers->get('referer', ''));
        if ($referer !== '' && ! str_contains($referer, '/lien-he/zalo')) {
            return Str::limit($referer, 495, '');
        }

        return '';
    }

    /**
     * @return array<string, string>
     */
    private function buildContactInfo(
        Request $request,
        ?StoreInfo $store,
        string $zaloPhone,
        string $zaloUrl
    ): array {
        $companyName = $store?->company_name ?: 'Công ty TNHH Công Nghệ Zenshop';
        $phone = $store?->phone ?: '1900 0000';
        $phoneDigits = preg_replace('/[^0-9+]/', '', $phone) ?: '19000000';
        $address = $store?->address ?: '123 Nguyễn Văn Linh, Quận 7, TP.HCM';
        $email = $store?->email ?: 'hello@zenshop.example';
        $openingHours = trim((string) ($store?->opening_hours ?? '')) ?: '08:00 - 21:00 (Thứ 2 - Chủ nhật)';
        $website = $request->getSchemeAndHttpHost() ?: config('app.url', 'http://localhost');

        return [
            'brand_name' => 'Zenshop',
            'subtitle' => 'Công nghệ & Thiết bị',
            'company_name' => $companyName,
            'phone' => $phone,
            'phone_raw' => $phoneDigits,
            'zalo_phone' => $zaloPhone,
            'zalo_url' => $zaloUrl,
            'email' => $email,
            'address' => $address,
            'opening_hours' => $openingHours,
            'website' => $website,
            'description' => "{$companyName} — Chuyên cung cấp Laptop, Linh kiện PC chính hãng, tư vấn Build PC chuẩn kỹ thuật và bảo hành điện tử theo Serial/IMEI tại cửa hàng.",
        ];
    }
}
