import { ImageOff } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function FallbackImage({
    src,
    alt = '',
    className = '',
    fallbackClassName = '',
    iconClassName = 'w-8 h-8 text-slate-400',
    fallbackLabel = 'Zenshop',
}) {
    const [failed, setFailed] = useState(!src);

    useEffect(() => {
        setFailed(!src);
    }, [src]);

    if (failed || !src) {
        return (
            <div
                role="img"
                aria-label={alt || fallbackLabel}
                className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 select-none ${fallbackClassName || className}`}
            >
                <ImageOff className={iconClassName} />
                <span className="mt-1.5 text-[11px] font-medium text-slate-400 text-center px-2 line-clamp-1">
                    {fallbackLabel}
                </span>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            className={className}
            onError={() => setFailed(true)}
            loading="lazy"
        />
    );
}
