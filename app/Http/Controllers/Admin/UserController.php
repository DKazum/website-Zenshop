<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $roleFilter = (string) $request->query('role', 'all');
        $currentAdminId = (int) $request->user()->id;

        $query = User::query()
            ->withCount([
                'orders',
                'inventoryReceipts',
                'blogs',
                'customerCallLogs',
                'staffCallLogs',
                'reviews',
            ])
            ->orderByRaw("CASE role WHEN 'admin' THEN 1 WHEN 'sales' THEN 2 WHEN 'warehouse' THEN 3 ELSE 4 END")
            ->orderByDesc('id');

        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function ($sub) use ($escaped): void {
                $sub->where('name', 'like', "%{$escaped}%")
                    ->orWhere('email', 'like', "%{$escaped}%")
                    ->orWhere('phone', 'like', "%{$escaped}%");
            });
        }

        if (in_array($roleFilter, ['admin', 'sales', 'warehouse', 'customer'], true)) {
            $query->where('role', $roleFilter);
        }

        $users = $query->paginate(12)->withQueryString();
        $users->through(function (User $u) use ($currentAdminId): array {
            $linkedCount = (int) $u->orders_count
                + (int) $u->inventory_receipts_count
                + (int) $u->blogs_count
                + (int) $u->customer_call_logs_count
                + (int) $u->staff_call_logs_count
                + (int) $u->reviews_count;

            return [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'phone' => $u->phone,
                'role' => $u->role,
                'is_active' => (bool) $u->is_active,
                'is_self' => (int) $u->id === $currentAdminId,
                'linked_count' => $linkedCount,
                'created_at' => $u->created_at?->format('d/m/Y H:i'),
            ];
        });

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'stats' => [
                'all' => User::count(),
                'admin' => User::where('role', 'admin')->count(),
                'sales' => User::where('role', 'sales')->count(),
                'warehouse' => User::where('role', 'warehouse')->count(),
                'customer' => User::where('role', 'customer')->count(),
                'inactive' => User::where('is_active', false)->count(),
            ],
            'filters' => [
                'q' => $search,
                'role' => $roleFilter,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $cleanPhone = preg_replace('/\s+/', '', trim((string) $request->input('phone', ''))) ?? '';
        $request->merge([
            'name' => trim((string) $request->input('name', '')),
            'email' => strtolower(trim((string) $request->input('email', ''))),
            'phone' => $cleanPhone,
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['required', 'string', 'regex:/^[0-9]{10}$/', 'unique:users,phone'],
            'password' => ['required', 'string', 'min:8', 'max:100'],
            'role' => ['required', 'string', 'in:admin,sales,warehouse'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Vui lòng nhập họ tên nhân sự.',
            'email.required' => 'Vui lòng nhập địa chỉ email.',
            'email.email' => 'Định dạng email không hợp lệ.',
            'email.unique' => 'Email này đã được sử dụng trên hệ thống.',
            'phone.required' => 'Vui lòng nhập số điện thoại.',
            'phone.regex' => 'Số điện thoại phải gồm đúng 10 chữ số.',
            'phone.unique' => 'Số điện thoại này đã được sử dụng.',
            'password.required' => 'Vui lòng nhập mật khẩu khởi tạo.',
            'password.min' => 'Mật khẩu cần tối thiểu 8 ký tự.',
            'role.in' => 'Vai trò nhân sự mới phải thuộc Quản trị viên, Nhân viên Bán hàng & CSKH hoặc Nhân viên Kho.',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        $user->forceFill(['email_verified_at' => now()])->save();

        $roleLabel = match ($user->role) {
            'admin' => 'Quản trị viên',
            'sales' => 'Nhân viên Bán hàng & CSKH',
            'warehouse' => 'Nhân viên Kho',
            default => 'Khách hàng',
        };

        return back()->with('success', "Đã tạo tài khoản nhân sự \"{$user->name}\" ({$roleLabel}).");
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $isSelf = (int) $user->id === (int) $request->user()->id;

        if ($isSelf) {
            if ($request->filled('role') && $request->input('role') !== $user->role) {
                return back()
                    ->with('error', 'Bạn không được phép tự đổi vai trò của chính tài khoản đang đăng nhập.')
                    ->withErrors(['role' => 'Không thể tự đổi vai trò của chính mình.']);
            }

            if ($request->has('is_active') && ! $request->boolean('is_active')) {
                return back()
                    ->with('error', 'Bạn không được phép tự khóa tài khoản đang đăng nhập.')
                    ->withErrors(['is_active' => 'Không thể tự khóa tài khoản của chính mình.']);
            }
        }

        $cleanPhone = preg_replace('/\s+/', '', trim((string) $request->input('phone', ''))) ?? '';
        $request->merge([
            'name' => trim((string) $request->input('name', '')),
            'email' => strtolower(trim((string) $request->input('email', ''))),
            'phone' => $cleanPhone,
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'phone' => [
                'required',
                'string',
                'regex:/^[0-9]{10}$/',
                Rule::unique('users', 'phone')->ignore($user->id),
            ],
            'password' => ['nullable', 'string', 'min:8', 'max:100'],
            'role' => ['required', 'string', 'in:admin,sales,warehouse,customer'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Vui lòng nhập họ tên.',
            'email.required' => 'Vui lòng nhập địa chỉ email.',
            'email.email' => 'Định dạng email không hợp lệ.',
            'email.unique' => 'Email này đã thuộc về tài khoản khác.',
            'phone.required' => 'Vui lòng nhập số điện thoại.',
            'phone.regex' => 'Số điện thoại phải gồm đúng 10 chữ số.',
            'phone.unique' => 'Số điện thoại này đã thuộc về tài khoản khác.',
            'password.min' => 'Mật khẩu đặt lại cần tối thiểu 8 ký tự.',
            'role.in' => 'Vai trò được chọn không hợp lệ.',
        ]);

        $payload = [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'role' => $isSelf ? $user->role : $validated['role'],
            'is_active' => $isSelf ? true : (bool) ($validated['is_active'] ?? $user->is_active),
        ];

        if (! empty($validated['password'])) {
            $payload['password'] = Hash::make($validated['password']);
        }

        $user->update($payload);

        return back()->with('success', "Đã cập nhật tài khoản \"{$user->name}\".");
    }

    public function toggleActive(Request $request, User $user): RedirectResponse
    {
        if ((int) $user->id === (int) $request->user()->id) {
            return back()->with('error', 'Bạn không được phép tự khóa tài khoản đang đăng nhập của chính mình.');
        }

        $user->update([
            'is_active' => ! $user->is_active,
        ]);

        $actionText = $user->is_active ? 'mở khóa' : 'khóa vô hiệu hóa';

        return back()->with('success', "Đã {$actionText} tài khoản \"{$user->name}\".");
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ((int) $user->id === (int) $request->user()->id) {
            return back()->with('error', 'Bạn không được phép tự xóa tài khoản đang đăng nhập của chính mình.');
        }

        $linkedReasons = [];

        if ($user->orders()->exists()) {
            $linkedReasons[] = 'đơn hàng';
        }
        if ($user->inventoryReceipts()->exists()) {
            $linkedReasons[] = 'phiếu nhập kho';
        }
        if ($user->blogs()->exists()) {
            $linkedReasons[] = 'bài viết tin tức';
        }
        if ($user->customerCallLogs()->exists() || $user->staffCallLogs()->exists()) {
            $linkedReasons[] = 'lịch sử cuộc gọi tư vấn';
        }
        if ($user->reviews()->exists()) {
            $linkedReasons[] = 'đánh giá sản phẩm';
        }

        if (! empty($linkedReasons)) {
            $joined = implode(', ', $linkedReasons);

            return back()->with(
                'error',
                "Không thể xóa tài khoản \"{$user->name}\" vì đã có dữ liệu liên kết ({$joined}). Vui lòng dùng nút Khóa tài khoản để bảo toàn lịch sử hệ thống."
            );
        }

        $name = $user->name;
        $user->delete();

        return back()->with('success', "Đã xóa vĩnh viễn tài khoản \"{$name}\".");
    }
}
