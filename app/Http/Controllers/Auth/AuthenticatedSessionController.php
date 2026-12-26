<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/Login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        $user = $request->user();

        if ($user && in_array($user->role, ['admin', 'sales', 'warehouse'], true)) {
            $request->session()->forget('url.intended');

            return match ($user->role) {
                'admin' => redirect()->route('admin.dashboard'),
                'sales' => redirect()->route('admin.orders.index'),
                'warehouse' => redirect()->route('admin.dispatch.index'),
            };
        }

        $intended = (string) $request->session()->get('url.intended', '');
        $intendedPath = (string) (parse_url($intended, PHP_URL_PATH) ?? '');
        if ($intendedPath === '/admin' || str_starts_with($intendedPath, '/admin/')) {
            $request->session()->forget('url.intended');

            return redirect()->route('home');
        }

        return redirect()->intended(route('home', absolute: false));
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return redirect('/');
    }
}
