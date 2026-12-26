<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\ProductVariant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $orders = Order::query()
            ->excludeUnpaidSepay()
            ->with(['orderItems', 'coupon:id,code'])
            ->where('user_id', $user->id)
            ->latest('id')
            ->get()
            ->map(fn (Order $order): array => [
                'id' => $order->id,
                'order_code' => $order->order_code,
                'status' => $order->status,
                'payment_method' => $order->payment_method,
                'payment_status' => $order->payment_status,
                'sepay_trans_id' => $order->sepay_trans_id,
                'paid_at' => $order->paid_at?->format('d/m/Y H:i:s'),
                'discount_amount' => (float) $order->discount_amount,
                'total_amount' => (float) $order->total_amount,
                'coupon_code' => $order->coupon?->code,
                'cancel_reason' => $order->cancel_reason,
                'note' => $order->note,
                'created_at' => $order->created_at?->format('d/m/Y H:i'),
                'items' => $order->orderItems->map(fn ($item): array => [
                    'id' => $item->id,
                    'product_name' => $item->product_name,
                    'quantity' => (int) $item->quantity,
                    'unit_price' => (float) $item->unit_price,
                    'subtotal' => (float) $item->subtotal,
                ])->values()->all(),
            ])
            ->values();

        return Inertia::render('Client/Account/Index', [
            'orders' => $orders,
            'initialTab' => $request->query('tab') === 'orders' ? 'orders' : 'profile',
        ]);
    }

    private function ensureStaffCannotModifyAccount(Request $request): void
    {
        if (in_array($request->user()?->role, ['sales', 'warehouse'], true)) {
            abort(403, 'Nhân viên không có quyền tự ý thay đổi thông tin tài khoản. Vui lòng liên hệ Quản trị viên.');
        }
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $this->ensureStaffCannotModifyAccount($request);

        $user = $request->user();
        $wantsPasswordChange = $request->filled('password') || $request->filled('password_confirmation');

        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'phone' => [
                'required',
                'string',
                'max:15',
                'regex:/^[0-9+\-\s]{8,15}$/',
                Rule::unique('users', 'phone')->ignore($user->id),
            ],
            'email' => [
                'required',
                'string',
                'lowercase',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
        ];

        if ($wantsPasswordChange) {
            $rules['current_password'] = ['required', 'current_password'];
            $rules['password'] = ['required', Password::defaults(), 'confirmed'];
        }

        $validated = $request->validate($rules, [
            'name.required' => 'Vui lòng nhập họ và tên.',
            'phone.required' => 'Vui lòng nhập số điện thoại.',
            'phone.regex' => 'Số điện thoại không đúng định dạng.',
            'phone.unique' => 'Số điện thoại này đã được tài khoản khác sử dụng.',
            'email.required' => 'Vui lòng nhập email.',
            'email.email' => 'Email không đúng định dạng.',
            'email.unique' => 'Email này đã được tài khoản khác sử dụng.',
            'current_password.required' => 'Vui lòng nhập mật khẩu hiện tại để đổi mật khẩu mới.',
            'current_password.current_password' => 'Mật khẩu hiện tại không chính xác.',
            'password.required' => 'Vui lòng nhập mật khẩu mới.',
            'password.confirmed' => 'Xác nhận mật khẩu mới không khớp.',
        ]);

        DB::transaction(function () use ($user, $validated, $wantsPasswordChange): void {
            $user->fill([
                'name' => trim($validated['name']),
                'phone' => trim($validated['phone']),
                'email' => $validated['email'],
            ]);

            if ($user->isDirty('email')) {
                $user->email_verified_at = null;
            }

            if ($wantsPasswordChange) {
                $user->password = Hash::make($validated['password']);
            }

            $user->save();
        });

        $message = $wantsPasswordChange
            ? 'Cập nhật thông tin cá nhân và mật khẩu thành công.'
            : 'Cập nhật thông tin cá nhân thành công.';

        return back()->with('success', $message);
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $this->ensureStaffCannotModifyAccount($request);

        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', Password::defaults(), 'confirmed'],
        ], [
            'current_password.required' => 'Vui lòng nhập mật khẩu hiện tại.',
            'current_password.current_password' => 'Mật khẩu hiện tại không chính xác.',
            'password.required' => 'Vui lòng nhập mật khẩu mới.',
            'password.confirmed' => 'Xác nhận mật khẩu mới không khớp.',
        ]);

        $request->user()->update([
            'password' => Hash::make($validated['password']),
        ]);

        return back()->with('success', 'Đổi mật khẩu thành công.');
    }

    public function destroy(Request $request): RedirectResponse
    {
        $this->ensureStaffCannotModifyAccount($request);

        $user = $request->user();
        if ($user->role === 'admin') {
            abort(403, 'Quản trị viên không thể tự xóa tài khoản đang đăng nhập.');
        }

        $request->validate([
            'password' => ['required', 'current_password'],
        ], [
            'password.required' => 'Vui lòng nhập mật khẩu để xác nhận xóa tài khoản.',
            'password.current_password' => 'Mật khẩu xác nhận không chính xác.',
        ]);

        if (
            $user->orders()->excludeUnpaidSepay()->exists()
            || $user->inventoryReceipts()->exists()
            || $user->blogs()->exists()
            || $user->customerCallLogs()->exists()
            || $user->staffCallLogs()->exists()
            || $user->reviews()->exists()
        ) {
            return back()->with('error', 'Tài khoản đã có lịch sử giao dịch trên hệ thống nên không thể tự xóa vĩnh viễn.');
        }

        Auth::logout();
        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }

    public function cancelOrder(Request $request, Order $order): RedirectResponse
    {
        if ((int) $order->user_id !== (int) $request->user()->id) {
            abort(403, 'Bạn không có quyền thao tác trên đơn hàng này.');
        }

        if ($order->payment_method === 'sepay' && $order->payment_status !== 'paid') {
            abort(404);
        }

        if ($order->status !== 'pending') {
            return back()->with('error', 'Chỉ có thể hủy đơn hàng đang ở trạng thái chờ xác nhận.');
        }

        $cancelled = false;

        DB::transaction(function () use ($order, &$cancelled): void {
            $lockedOrder = Order::with('orderItems')
                ->where('id', $order->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedOrder->status !== 'pending' || ($lockedOrder->payment_method === 'sepay' && $lockedOrder->payment_status !== 'paid')) {
                return;
            }

            foreach ($lockedOrder->orderItems as $item) {
                ProductVariant::where('id', $item->product_variant_id)
                    ->lockForUpdate()
                    ->increment('stock_quantity', $item->quantity);
            }

            if ($lockedOrder->coupon_id) {
                $coupon = Coupon::where('id', $lockedOrder->coupon_id)
                    ->lockForUpdate()
                    ->first();

                if ($coupon && $coupon->used_count > 0) {
                    $coupon->decrement('used_count');
                }
            }

            $lockedOrder->update([
                'status' => 'cancelled',
                'cancel_reason' => 'Khách hàng yêu cầu hủy đơn',
            ]);

            $cancelled = true;
        });

        if (! $cancelled) {
            return back()->with('error', 'Chỉ có thể hủy đơn hàng đang ở trạng thái chờ xác nhận.');
        }

        return back()->with('success', "Đã hủy đơn hàng {$order->order_code}.");
    }
}
