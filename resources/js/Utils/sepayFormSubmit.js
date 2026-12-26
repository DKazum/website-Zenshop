import { router } from '@inertiajs/react';

/**
 * Create a hidden HTML POST form and submit directly to SePay Checkout endpoint
 * so the browser navigates natively without XHR/AJAX CORS errors.
 */
export function submitSepayCheckoutForm(checkoutUrl, formFields = {}) {
    if (!checkoutUrl || typeof document === 'undefined') {
        return;
    }

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = checkoutUrl;
    form.style.display = 'none';

    Object.entries(formFields).forEach(([name, value]) => {
        if (value === null || value === undefined) {
            return;
        }
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = String(value);
        form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
}

/**
 * Fetch fresh signed SePay checkout fields for an unpaid order and submit the hidden POST form.
 */
export async function triggerSepayRetry(orderCode) {
    const encoded = encodeURIComponent(orderCode);
    const response = await window.axios.post(`/payment/sepay/init/${encoded}`);
    const payload = response?.data ?? {};

    if (payload.already_paid && payload.redirect_url) {
        router.visit(payload.redirect_url);
        return;
    }

    if (payload.secretConfigured && payload.checkoutUrl && payload.formFields) {
        submitSepayCheckoutForm(payload.checkoutUrl, payload.formFields);
        return;
    }

    router.visit(`/payment/sepay/pay/${encoded}`);
}
