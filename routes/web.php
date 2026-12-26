<?php

use App\Http\Controllers\Admin\BlogController as AdminBlogController;
use App\Http\Controllers\Admin\BrandController as AdminBrandController;
use App\Http\Controllers\Admin\CallLogController as AdminCallLogController;
use App\Http\Controllers\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\DispatchController as AdminDispatchController;
use App\Http\Controllers\Admin\InventoryReceiptController as AdminInventoryReceiptController;
use App\Http\Controllers\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Admin\PromotionController as AdminPromotionController;
use App\Http\Controllers\Admin\ReviewController as AdminReviewController;
use App\Http\Controllers\Admin\StoreInfoController as AdminStoreInfoController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\Admin\WarrantyController as AdminWarrantyController;
use App\Http\Controllers\Client\AccountController;
use App\Http\Controllers\Client\BlogController;
use App\Http\Controllers\Client\CartController;
use App\Http\Controllers\Client\CheckoutController;
use App\Http\Controllers\Client\ContactController;
use App\Http\Controllers\Client\HomeController;
use App\Http\Controllers\Client\PaymentController;
use App\Http\Controllers\Client\PcBuilderController;
use App\Http\Controllers\Client\ProductController;
use App\Http\Controllers\Client\ReviewController as ClientReviewController;
use App\Http\Controllers\Client\WarrantyController;
use App\Http\Controllers\ProfileController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', [HomeController::class, 'index'])->name('home');

Route::get('/products', [ProductController::class, 'index'])->name('products.index');
Route::get('/products/{slug}', [ProductController::class, 'show'])->name('products.show');

Route::get('/pc-builder', [PcBuilderController::class, 'index'])->name('pc-builder.index');
Route::post('/pc-builder/check-compatibility', [PcBuilderController::class, 'checkCompatibility'])->name('pc-builder.check');
Route::post('/pc-builder/add-to-cart', [PcBuilderController::class, 'addToCart'])->name('pc-builder.add-to-cart');

Route::get('/cart', [CartController::class, 'index'])->name('cart.index');
Route::post('/cart/quick-add', [CartController::class, 'quickAdd'])->name('cart.quick-add');
Route::patch('/cart/items/{cartItem}', [CartController::class, 'updateItem'])->name('cart.items.update');
Route::delete('/cart/items/{cartItem}', [CartController::class, 'removeItem'])->name('cart.items.destroy');
Route::post('/cart/apply-coupon', [CartController::class, 'applyCoupon'])->name('cart.apply-coupon');
Route::delete('/cart/coupon', [CartController::class, 'removeCoupon'])->name('cart.remove-coupon');

Route::get('/checkout', [CheckoutController::class, 'index'])->name('checkout.index');
Route::post('/checkout', [CheckoutController::class, 'store'])->name('checkout.store');
Route::get('/checkout/success/{orderCode}', [CheckoutController::class, 'success'])->name('checkout.success');
Route::get('/orders/{orderCode}', [CheckoutController::class, 'success'])->name('orders.show');

Route::get('/payment/sepay/pay/{orderCode}', [PaymentController::class, 'pay'])->name('payment.sepay.pay');
Route::post('/payment/sepay/init/{orderCode}', [PaymentController::class, 'initJson'])->name('payment.sepay.init');
Route::get('/payment/sepay/success', [PaymentController::class, 'returnSuccess'])->name('payment.sepay.success');
Route::get('/payment/sepay/error', [PaymentController::class, 'returnError'])->name('payment.sepay.error');
Route::get('/payment/sepay/cancel', [PaymentController::class, 'returnCancel'])->name('payment.sepay.cancel');
Route::get('/payment/sepay/failed', [PaymentController::class, 'failed'])->name('payment.sepay.failed');
Route::post('/payment/sepay/rebuy', [PaymentController::class, 'rebuy'])->name('payment.sepay.rebuy');

Route::get('/warranty-check', [WarrantyController::class, 'index'])->name('warranty.check');

Route::get('/blogs', [BlogController::class, 'index'])->name('blogs.index');
Route::get('/blogs/{slug}', [BlogController::class, 'show'])->name('blogs.show');

Route::post('/contact/track', [ContactController::class, 'track'])->name('contact.track');
Route::get('/lien-he/zalo', [ContactController::class, 'zalo'])->name('contact.zalo');
Route::get('/lien-he/goi-dien', [ContactController::class, 'phone'])->name('contact.phone');

Route::middleware(['auth', 'active'])->group(function () {
    Route::get('/account', [AccountController::class, 'index'])->name('account.index');
    Route::get('/profile', fn () => redirect()->route('account.index'))->name('profile.edit');

    // Chỉ cho phép Khách hàng (role:customer) tự chỉnh sửa / đổi mật khẩu / xóa tài khoản cá nhân;
    // nhân viên nội bộ (sales, warehouse) gửi POST/PUT/PATCH/DELETE sẽ bị chặn 403 Forbidden.
    Route::middleware('role:customer')->group(function () {
        Route::match(['post', 'put', 'patch'], '/account', [AccountController::class, 'updateProfile']);
        Route::delete('/account', [AccountController::class, 'destroy'])->name('account.destroy');

        Route::match(['post', 'put', 'patch'], '/account/profile', [AccountController::class, 'updateProfile'])->name('account.profile.update');
        Route::delete('/account/profile', [AccountController::class, 'destroy']);

        Route::match(['post', 'put', 'patch'], '/account/password', [AccountController::class, 'updatePassword'])->name('account.password.update');

        Route::match(['post', 'put', 'patch'], '/profile', [ProfileController::class, 'update'])->name('profile.update');
        Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
    });

    Route::post('/account/orders/{order}/cancel', [AccountController::class, 'cancelOrder'])->name('account.orders.cancel');

    Route::post('/products/{product}/reviews', [ClientReviewController::class, 'store'])->name('reviews.store');
    Route::delete('/reviews/{review}', [ClientReviewController::class, 'destroy'])->name('reviews.destroy');

    // Redirect /dashboard strictly according to authenticated user's role
    Route::get('/dashboard', function (Request $request) {
        return match ($request->user()?->role) {
            'admin' => redirect()->route('admin.dashboard'),
            'sales' => redirect()->route('admin.orders.index'),
            'warehouse' => redirect()->route('admin.dispatch.index'),
            default => redirect()->route('home'),
        };
    })->name('dashboard');
});

/*
|--------------------------------------------------------------------------
| Strict Separation of Duties RBAC (/admin)
|--------------------------------------------------------------------------
| Each role strictly owns only its assigned functional modules.
*/
Route::prefix('admin')->middleware(['auth', 'active'])->group(function () {
    // 1. ONLY role:admin (Revenue Dashboard, Users, Categories, Brands, Products, Promotions & Banners, Blogs, Store Info)
    Route::middleware('role:admin')->group(function () {
        Route::get('/', [AdminDashboardController::class, 'index'])->name('admin.dashboard');

        Route::get('/users', [AdminUserController::class, 'index'])->name('admin.users.index');
        Route::post('/users', [AdminUserController::class, 'store'])->name('admin.users.store');
        Route::put('/users/{user}', [AdminUserController::class, 'update'])->name('admin.users.update');
        Route::patch('/users/{user}/toggle-active', [AdminUserController::class, 'toggleActive'])->name('admin.users.toggle-active');
        Route::delete('/users/{user}', [AdminUserController::class, 'destroy'])->name('admin.users.destroy');

        Route::get('/categories', [AdminCategoryController::class, 'index'])->name('admin.categories.index');
        Route::post('/categories', [AdminCategoryController::class, 'store'])->name('admin.categories.store');
        Route::put('/categories/{category}', [AdminCategoryController::class, 'update'])->name('admin.categories.update');
        Route::patch('/categories/{category}/toggle', [AdminCategoryController::class, 'toggleActive'])->name('admin.categories.toggle');
        Route::delete('/categories/{category}', [AdminCategoryController::class, 'destroy'])->name('admin.categories.destroy');

        Route::get('/brands', [AdminBrandController::class, 'index'])->name('admin.brands.index');
        Route::post('/brands', [AdminBrandController::class, 'store'])->name('admin.brands.store');
        Route::put('/brands/{brand}', [AdminBrandController::class, 'update'])->name('admin.brands.update');
        Route::patch('/brands/{brand}/toggle', [AdminBrandController::class, 'toggleActive'])->name('admin.brands.toggle');
        Route::delete('/brands/{brand}', [AdminBrandController::class, 'destroy'])->name('admin.brands.destroy');

        Route::get('/products', [AdminProductController::class, 'index'])->name('admin.products.index');
        Route::get('/products/create', [AdminProductController::class, 'create'])->name('admin.products.create');
        Route::post('/products', [AdminProductController::class, 'store'])->name('admin.products.store');
        Route::get('/products/{product}/edit', [AdminProductController::class, 'edit'])->name('admin.products.edit');
        Route::put('/products/{product}', [AdminProductController::class, 'update'])->name('admin.products.update');
        Route::patch('/products/{product}/toggle-active', [AdminProductController::class, 'toggleActive'])->name('admin.products.toggle');

        Route::get('/promotions', [AdminPromotionController::class, 'index'])->name('admin.promotions.index');
        Route::post('/promotions/coupons', [AdminPromotionController::class, 'storeCoupon'])->name('admin.promotions.coupons.store');
        Route::patch('/promotions/coupons/{coupon}/toggle', [AdminPromotionController::class, 'toggleCoupon'])->name('admin.promotions.coupons.toggle');
        Route::delete('/promotions/coupons/{coupon}', [AdminPromotionController::class, 'destroyCoupon'])->name('admin.promotions.coupons.destroy');
        Route::post('/promotions/banners', [AdminPromotionController::class, 'storeBanner'])->name('admin.promotions.banners.store');
        Route::match(['post', 'put'], '/promotions/banners/{banner}', [AdminPromotionController::class, 'updateBanner'])->name('admin.promotions.banners.update');
        Route::patch('/promotions/banners/{banner}/toggle', [AdminPromotionController::class, 'toggleBanner'])->name('admin.promotions.banners.toggle');
        Route::patch('/promotions/banners/{banner}/order', [AdminPromotionController::class, 'updateBannerOrder'])->name('admin.promotions.banners.order');
        Route::delete('/promotions/banners/{banner}', [AdminPromotionController::class, 'destroyBanner'])->name('admin.promotions.banners.destroy');

        Route::get('/blogs', [AdminBlogController::class, 'index'])->name('admin.blogs.index');
        Route::post('/blogs', [AdminBlogController::class, 'store'])->name('admin.blogs.store');
        Route::put('/blogs/{blog}', [AdminBlogController::class, 'update'])->name('admin.blogs.update');
        Route::patch('/blogs/{blog}/toggle', [AdminBlogController::class, 'toggleActive'])->name('admin.blogs.toggle');
        Route::delete('/blogs/{blog}', [AdminBlogController::class, 'destroy'])->name('admin.blogs.destroy');

        Route::get('/store-info', [AdminStoreInfoController::class, 'edit'])->name('admin.store-info.edit');
        Route::match(['post', 'put', 'patch'], '/store-info', [AdminStoreInfoController::class, 'update'])->name('admin.store-info.update');
    });

    // 2. ONLY role:sales (Orders, Electronic Warranties, Reviews, Call Logs)
    Route::middleware('role:sales')->group(function () {
        Route::get('/orders', [AdminOrderController::class, 'index'])->name('admin.orders.index');
        Route::post('/orders/{order}/approve', [AdminOrderController::class, 'approve'])->name('admin.orders.approve');
        Route::post('/orders/{order}/cancel', [AdminOrderController::class, 'cancel'])->name('admin.orders.cancel');

        Route::get('/warranties', [AdminWarrantyController::class, 'index'])->name('admin.warranties.index');
        Route::post('/warranties/{warranty}/history', [AdminWarrantyController::class, 'addHistory'])->name('admin.warranties.history');
        Route::patch('/warranties/{warranty}/status', [AdminWarrantyController::class, 'updateStatus'])->name('admin.warranties.status');

        Route::get('/reviews', [AdminReviewController::class, 'index'])->name('admin.reviews.index');
        Route::patch('/reviews/{review}/toggle', [AdminReviewController::class, 'toggleVisibility'])->name('admin.reviews.toggle');
        Route::delete('/reviews/{review}', [AdminReviewController::class, 'destroy'])->name('admin.reviews.destroy');

        Route::get('/call-logs', [AdminCallLogController::class, 'index'])->name('admin.call-logs.index');
        Route::patch('/call-logs/{callLog}', [AdminCallLogController::class, 'update'])->name('admin.call-logs.update');
    });

    // 3. ONLY role:warehouse (Batch Inventory Receipts, Serial Dispatch)
    Route::middleware('role:warehouse')->group(function () {
        Route::get('/inventory/receipts', [AdminInventoryReceiptController::class, 'index'])->name('admin.inventory.index');
        Route::post('/inventory/receipts', [AdminInventoryReceiptController::class, 'store'])->name('admin.inventory.store');

        Route::get('/dispatch', [AdminDispatchController::class, 'index'])->name('admin.dispatch.index');
        Route::get('/dispatch/{order}', [AdminDispatchController::class, 'show'])->name('admin.dispatch.show');
        Route::post('/dispatch/{order}/scan', [AdminDispatchController::class, 'scanSerial'])->name('admin.dispatch.scan');
        Route::delete('/dispatch/{order}/serials/{productSerial}', [AdminDispatchController::class, 'removeSerial'])->name('admin.dispatch.remove-serial');
        Route::post('/dispatch/{order}/complete', [AdminDispatchController::class, 'complete'])->name('admin.dispatch.complete');
    });
});

require __DIR__.'/auth.php';
