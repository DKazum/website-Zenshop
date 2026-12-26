<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\StoreInfo;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class StoreInfoController extends Controller
{
    public function edit(Request $request): Response
    {
        $this->ensureAdminOnly($request);

        $store = $this->resolveSingletonStore();
        $zaloPhone = preg_replace('/\D+/', '', (string) ($store->zalo_phone ?? '')) ?? '';

        return Inertia::render('Admin/StoreInfo/Edit', [
            'storeRecord' => [
                'id' => $store->id,
                'company_name' => $store->company_name,
                'business_license' => $store->business_license ?? '',
                'issue_date' => $store->issue_date?->format('Y-m-d') ?? '',
                'address' => $store->address,
                'phone' => $store->phone,
                'zalo_phone' => $zaloPhone,
                'email' => $store->email,
                'opening_hours' => $store->opening_hours ?? '08:00 - 21:00 (Thứ 2 - Chủ nhật)',
                'updated_at' => $store->updated_at?->format('d/m/Y H:i'),
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $this->ensureAdminOnly($request);

        $rawZaloInput = (string) $request->input('zalo_phone', '');
        if (trim($rawZaloInput) === '' && $request->filled('zalo_url')) {
            $rawZaloInput = (string) $request->input('zalo_url', '');
        }

        $normalizedZaloPhone = StoreInfo::normalizeZaloPhone($rawZaloInput);
        $request->merge([
            'zalo_phone' => $normalizedZaloPhone,
        ]);

        $validated = $request->validate([
            'company_name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:20'],
            'zalo_phone' => ['required', 'string', 'regex:/^[0-9]{9,15}$/'],
            'email' => ['required', 'email', 'max:150'],
            'address' => ['required', 'string', 'max:255'],
            'opening_hours' => ['nullable', 'string', 'max:150'],
            'business_license' => ['nullable', 'string', 'max:100'],
            'issue_date' => ['nullable', 'date'],
        ], [
            'company_name.required' => 'Vui lòng nhập tên công ty / cửa hàng.',
            'phone.required' => 'Vui lòng nhập số Hotline.',
            'phone.max' => 'Số Hotline tối đa 20 ký tự.',
            'zalo_phone.required' => 'Vui lòng nhập số điện thoại Zalo của cửa hàng.',
            'zalo_phone.regex' => 'Số điện thoại Zalo không hợp lệ (chỉ gồm 9 - 15 chữ số).',
            'email.required' => 'Vui lòng nhập email liên hệ.',
            'email.email' => 'Định dạng email không hợp lệ.',
            'address.required' => 'Vui lòng nhập địa chỉ cửa hàng nhận máy.',
            'issue_date.date' => 'Ngày cấp giấy phép kinh doanh không hợp lệ.',
        ]);

        $zaloPhone = preg_replace('/\D+/', '', $validated['zalo_phone']) ?? '';
        $zaloUrl = 'https://zalo.me/'.$zaloPhone;

        $store = DB::transaction(function () use ($validated, $zaloPhone, $zaloUrl): StoreInfo {
            $singleton = $this->resolveSingletonStore();

            $singleton->update([
                'company_name' => trim($validated['company_name']),
                'phone' => substr(trim($validated['phone']), 0, 15),
                'zalo_phone' => $zaloPhone,
                'zalo_url' => $zaloUrl,
                'email' => trim($validated['email']),
                'address' => trim($validated['address']),
                'opening_hours' => trim((string) ($validated['opening_hours'] ?? '')) ?: '08:00 - 21:00 (Thứ 2 - Chủ nhật)',
                'business_license' => trim((string) ($validated['business_license'] ?? '')) ?: null,
                'issue_date' => ! empty($validated['issue_date']) ? $validated['issue_date'] : null,
            ]);

            // Dọn sạch nếu có bản ghi thừa để toàn hệ thống luôn đọc/ghi đúng 1 dòng duy nhất
            StoreInfo::query()->where('id', '!=', $singleton->id)->delete();

            return $singleton->fresh();
        });

        Cache::forget('store_info');

        Log::info('StoreInfoController@update saved singleton store_info', [
            'id' => $store->id,
            'phone' => $store->phone,
            'zalo_phone' => $store->zalo_phone,
            'zalo_url' => $store->zalo_url,
        ]);

        return back()->with(
            'success',
            "Đã lưu cấu hình cửa hàng! Trang /lien-he/zalo hiện trỏ tới {$zaloUrl}."
        );
    }

    private function ensureAdminOnly(Request $request): void
    {
        if ($request->user()?->role !== 'admin') {
            abort(403, 'Chỉ Quản trị viên mới có quyền chỉnh sửa cấu hình thông tin cửa hàng.');
        }
    }

    private function resolveSingletonStore(): StoreInfo
    {
        $store = StoreInfo::query()->orderBy('id')->first();

        if ($store) {
            StoreInfo::query()->where('id', '!=', $store->id)->delete();

            return $store;
        }

        return StoreInfo::create([
            'company_name' => 'Công ty TNHH Công Nghệ Zenshop',
            'business_license' => '0312345678',
            'issue_date' => '2024-01-15',
            'address' => '123 Nguyễn Văn Linh, Quận 7, TP.HCM',
            'phone' => '1900 0000',
            'zalo_phone' => '',
            'zalo_url' => null,
            'email' => 'hello@zenshop.example',
        ]);
    }
}
