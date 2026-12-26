import { useState } from 'react';

export default function PasswordField({
    id,
    name,
    label,
    value,
    onChange,
    placeholder = 'Nhập mật khẩu',
    autoComplete = 'current-password',
    required = false,
    error = null,
    inputClassName = 'border-slate-300 bg-white',
}) {
    const [visible, setVisible] = useState(false);

    return (
        <div>
            {label && (
                <label
                    htmlFor={id}
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                    {label}
                </label>
            )}
            <div className="relative">
                <input
                    id={id}
                    name={name || id}
                    type={visible ? 'text' : 'password'}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    required={required}
                    className={`w-full rounded-lg pr-16 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-zen-cyan focus:ring-zen-cyan ${inputClassName}`}
                />
                <button
                    type="button"
                    onClick={() => setVisible((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded text-xs font-semibold text-slate-500 hover:text-zen-cyan transition"
                >
                    {visible ? 'Ẩn' : 'Hiện'}
                </button>
            </div>
            {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
        </div>
    );
}
