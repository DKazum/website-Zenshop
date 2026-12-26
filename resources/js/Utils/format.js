export function formatVnd(value) {
    const number = Number(value ?? 0);
    if (!Number.isFinite(number)) {
        return '0đ';
    }
    return new Intl.NumberFormat('vi-VN').format(Math.round(number)) + 'đ';
}

export function formatPaymentMethodLabel(method) {
    const normalized = String(method || '').trim().toLowerCase();
    if (!normalized || normalized === 'sepay' || normalized === 'bank_transfer') {
        return 'Chuyển khoản ngân hàng (VietQR - SePay)';
    }
    return String(method);
}

export const SPEC_LABELS = {
    cpu: 'Vi xử lý (CPU)',
    ram: 'Bộ nhớ RAM',
    storage: 'Ổ cứng lưu trữ',
    gpu: 'Card đồ họa',
    screen: 'Màn hình',
    socket: 'Socket',
    cores_threads: 'Số nhân / luồng',
    base_clock: 'Xung nhịp cơ bản',
    boost_clock: 'Xung nhịp tối đa',
    tdp: 'Công suất tiêu thụ (TDP)',
    chipset: 'Chipset',
    ram_type: 'Chuẩn RAM hỗ trợ',
    form_factor: 'Kích thước chuẩn',
    capacity: 'Dung lượng',
    bus_speed: 'Tốc độ Bus',
    gpu_chip: 'Chip đồ họa',
    vram: 'Bộ nhớ VRAM',
    recommended_psu: 'Nguồn khuyến nghị',
    interface: 'Chuẩn giao tiếp',
    read_speed: 'Tốc độ đọc',
    write_speed: 'Tốc độ ghi',
    psu_wattage: 'Công suất nguồn',
    efficiency: 'Hiệu suất nguồn',
    modular: 'Chuẩn dây cáp',
};

export function formatSpecLabel(key, schema = []) {
    if (Array.isArray(schema)) {
        const found = schema.find((item) => item?.key === key);
        if (found?.label) {
            return found.label;
        }
    }
    if (SPEC_LABELS[key]) {
        return SPEC_LABELS[key];
    }
    return String(key)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatSpecValue(key, value) {
    if (value === null || value === undefined || value === '') {
        return '—';
    }
    if (key === 'tdp' || key === 'psu_wattage' || key === 'recommended_psu') {
        const text = String(value);
        return /w$/i.test(text) ? text : `${text}W`;
    }
    return String(value);
}

export function extractSpecSummary(specifications = {}, limit = 3) {
    if (!specifications || typeof specifications !== 'object') {
        return '';
    }

    const orderedKeys = [
        'cpu',
        'ram',
        'storage',
        'gpu',
        'socket',
        'ram_type',
        'capacity',
        'bus_speed',
        'vram',
        'psu_wattage',
        'efficiency',
        'tdp',
        'chipset',
        'interface',
        'screen',
    ];

    const parts = [];

    for (const key of orderedKeys) {
        const val = specifications[key];
        if (val === undefined || val === null || val === '') {
            continue;
        }
        if (key === 'tdp') {
            parts.push(`TDP ${val}W`);
        } else if (key === 'psu_wattage') {
            parts.push(`${val}W`);
        } else {
            parts.push(String(val));
        }
        if (parts.length >= limit) {
            break;
        }
    }

    if (parts.length === 0) {
        return Object.values(specifications)
            .filter((val) => val !== null && val !== undefined && val !== '')
            .slice(0, limit)
            .map(String)
            .join(' • ');
    }

    return parts.join(' • ');
}

export async function copyToClipboard(text) {
    if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
    }
    const input = document.createElement('input');
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
}
