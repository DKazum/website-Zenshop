<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    /**
     * Handle an incoming request by verifying the authenticated user's active status and role.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user() ?? auth()->user();

        if (! $user || $user->is_active !== true || ! in_array($user->role, $roles, true)) {
            if (
                $user
                && $user->is_active === true
                && in_array($user->role, ['sales', 'warehouse'], true)
                && $request->is('account*', 'profile*', 'password*')
            ) {
                abort(403, 'Nhân viên không có quyền tự ý thay đổi thông tin tài khoản. Vui lòng liên hệ Quản trị viên.');
            }

            abort(403, 'Bạn không có quyền truy cập chức năng này.');
        }

        return $next($request);
    }
}
