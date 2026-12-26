function readCookie(name) {
    if (typeof document === 'undefined') {
        return '';
    }
    const match = document.cookie.match(
        new RegExp('(?:^|; )' + name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1') + '=([^;]*)'),
    );
    return match ? decodeURIComponent(match[1]) : '';
}

/**
 * Build href to /lien-he/zalo carrying the customer's current page URL in `?from=`
 * so clicking "Nhắn tin" inside /lien-he/zalo knows the exact source page where Zalo was opened.
 *
 * @param {string} targetPath
 * @param {string} [currentInertiaUrl]
 * @returns {string}
 */
export function buildZaloLandingHref(targetPath = '/lien-he/zalo', currentInertiaUrl = '') {
    let source = '';

    if (typeof window !== 'undefined') {
        if (currentInertiaUrl && currentInertiaUrl.startsWith('/')) {
            source = `${window.location.origin}${currentInertiaUrl}`;
        } else {
            source = window.location.href;
        }
    } else if (currentInertiaUrl) {
        source = currentInertiaUrl;
    }

    if (!source || source.includes('/lien-he/zalo')) {
        return targetPath;
    }

    const separator = targetPath.includes('?') ? '&' : '?';
    return `${targetPath}${separator}from=${encodeURIComponent(source)}`;
}

/**
 * Resolve the previous source page from which the customer opened /lien-he/zalo.
 * Falls back to the current page URL if opened directly.
 *
 * @param {string} [serverSourceUrl]
 * @returns {string}
 */
export function resolveZaloOriginSourceUrl(serverSourceUrl = '') {
    if (typeof window !== 'undefined') {
        try {
            const fromParam = new URLSearchParams(window.location.search).get('from') || '';
            if (fromParam.trim() !== '' && !fromParam.includes('/lien-he/zalo')) {
                return fromParam.trim();
            }
        } catch {
            // Ignore malformed query string
        }
    }

    if (serverSourceUrl && !serverSourceUrl.includes('/lien-he/zalo')) {
        return serverSourceUrl;
    }

    if (typeof document !== 'undefined' && document.referrer && !document.referrer.includes('/lien-he/zalo')) {
        return document.referrer;
    }

    if (typeof window !== 'undefined') {
        return `${window.location.origin}${window.location.pathname}`;
    }

    return '/lien-he/zalo';
}

/**
 * Fire-and-forget contact tracking call (POST /contact/track) using keepalive: true
 * ONLY when the customer directly clicks a `tel:` call link or the Zalo "Nhắn tin" button.
 *
 * @param {'zalo' | 'phone'} channel
 * @param {string | null} [customSourceUrl]
 */
export function trackContact(channel, customSourceUrl = null) {
    if (typeof window === 'undefined') {
        return;
    }

    const defaultCurrentUrl = `${window.location.origin}${window.location.pathname}${window.location.search}`;
    const sourceUrl = customSourceUrl || defaultCurrentUrl || '/';
    const csrfMeta =
        document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    const xsrfCookie = readCookie('XSRF-TOKEN');

    const headers = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    if (csrfMeta) {
        headers['X-CSRF-TOKEN'] = csrfMeta;
    }
    if (xsrfCookie) {
        headers['X-XSRF-TOKEN'] = xsrfCookie;
    }

    try {
        fetch('/contact/track', {
            method: 'POST',
            credentials: 'same-origin',
            keepalive: true,
            headers,
            body: JSON.stringify({
                channel,
                source_url: sourceUrl,
            }),
        }).catch(() => {});
    } catch {
        // Ignore network errors so user navigation is never interrupted
    }
}
