<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Http\Request;
use SePay\Builders\CheckoutBuilder;
use SePay\SePayClient;

class SePayService
{
    public function getEnvironment(): string
    {
        $env = strtolower(trim((string) config('services.sepay.env', 'sandbox')));

        return $env === SePayClient::ENVIRONMENT_PRODUCTION
            ? SePayClient::ENVIRONMENT_PRODUCTION
            : SePayClient::ENVIRONMENT_SANDBOX;
    }

    public function getMerchantId(): string
    {
        $merchantId = trim((string) config('services.sepay.merchant_id', 'SP-TEST-ND2B32B6'));

        return $merchantId !== '' ? $merchantId : 'SP-TEST-ND2B32B6';
    }

    public function getSecretKey(): string
    {
        return trim((string) config('services.sepay.secret_key', ''));
    }

    public function isSecretConfigured(): bool
    {
        return $this->getSecretKey() !== '';
    }

    public function makeClient(): SePayClient
    {
        return new SePayClient(
            $this->getMerchantId(),
            $this->getSecretKey(),
            $this->getEnvironment()
        );
    }

    /**
     * Build signed SePay Checkout URL & POST form fields for an order.
     *
     * @return array{
     *   checkoutUrl: string,
     *   formFields: array<string, mixed>,
     *   secretConfigured: bool,
     *   environment: string
     * }
     */
    public function buildCheckoutPayload(Order $order): array
    {
        $environment = $this->getEnvironment();
        $merchantId = $this->getMerchantId();
        $client = $this->makeClient();

        $amount = max(1, (int) round((float) $order->total_amount));

        $builder = CheckoutBuilder::make()
            ->merchant($merchantId)
            ->operation('PURCHASE')
            ->paymentMethod('BANK_TRANSFER')
            ->orderInvoiceNumber($order->order_code)
            ->orderAmount($amount)
            ->currency('VND')
            ->orderDescription("Thanh toan don hang {$order->order_code} tai Zenshop")
            ->successUrl(route('payment.sepay.success', ['order_code' => $order->order_code], true))
            ->errorUrl(route('payment.sepay.error', ['order_code' => $order->order_code], true))
            ->cancelUrl(route('payment.sepay.cancel', ['order_code' => $order->order_code], true));

        if ($order->user_id !== null) {
            $builder->customerId((string) $order->user_id);
        }

        $checkoutData = $builder->build();
        $formFields = $client->checkout()->generateFormFields($checkoutData);
        $checkoutUrl = $client->checkout()->getCheckoutUrl($environment);

        return [
            'checkoutUrl' => $checkoutUrl,
            'formFields' => $formFields,
            'secretConfigured' => $this->isSecretConfigured(),
            'environment' => $environment,
        ];
    }

    /**
     * Authenticate incoming SePay Payment Gateway IPN request via X-Secret-Key (timing-safe).
     */
    public function verifyIpnRequest(Request $request): bool
    {
        $expectedSecret = $this->getSecretKey();
        if ($expectedSecret === '') {
            return false;
        }

        $headerSecret = trim((string) $request->header('X-Secret-Key', ''));
        if ($headerSecret !== '') {
            return hash_equals($expectedSecret, $headerSecret);
        }

        $authHeader = trim((string) $request->header('Authorization', ''));
        if ($authHeader !== '' && preg_match('/^(?:Apikey|Bearer)\s+(.+)$/i', $authHeader, $matches)) {
            return hash_equals($expectedSecret, trim($matches[1]));
        }

        return false;
    }
}
