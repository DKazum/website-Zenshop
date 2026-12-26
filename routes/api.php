<?php

use App\Http\Controllers\Client\PaymentController;
use Illuminate\Support\Facades\Route;

Route::post('/sepay/ipn', [PaymentController::class, 'ipn'])->name('api.sepay.ipn');
