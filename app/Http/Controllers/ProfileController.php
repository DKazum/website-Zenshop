<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Display the user's profile form.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('Profile/Edit', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => session('status'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        if (in_array($request->user()?->role, ['sales', 'warehouse'], true)) {
            abort(403, 'Nhân viên không có quyền tự ý thay đổi thông tin tài khoản. Vui lòng liên hệ Quản trị viên.');
        }

        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return Redirect::route('profile.edit');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        if (in_array($request->user()?->role, ['sales', 'warehouse'], true)) {
            abort(403, 'Nhân viên không có quyền tự ý thay đổi thông tin tài khoản. Vui lòng liên hệ Quản trị viên.');
        }

        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();
        if (
            $user->orders()->exists()
            || $user->inventoryReceipts()->exists()
            || $user->blogs()->exists()
            || $user->customerCallLogs()->exists()
            || $user->staffCallLogs()->exists()
            || $user->reviews()->exists()
        ) {
            return back()->with('error', 'Tài khoản đã có dữ liệu liên kết nên không thể xóa vĩnh viễn.');
        }

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/');
    }
}
