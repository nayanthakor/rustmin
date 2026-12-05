import { Link } from '@inertiajs/react';

import { ICONS, type IconName } from './icons';

export type { IconName };

interface IconProps {
    name: IconName | (string & {});
    size?: 'sm' | 'lg';
    className?: string;
    label?: string;
    style?: React.CSSProperties;
}

/** A stroke icon from `icons.ts`. Decorative unless `label` is given. */
export function Icon({ name, size, className, label, style }: IconProps) {
    const classes = ['rm-icon', size && `rm-icon--${size}`, className].filter(Boolean).join(' ');
    return (
        <svg
            className={classes}
            viewBox="0 0 24 24"
            style={style}
            role={label ? 'img' : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
            dangerouslySetInnerHTML={{ __html: ICONS[name as IconName] ?? ICONS.key }}
        />
    );
}

/** The logo mark and wordmark. Edit here to rebrand. */
export function Brand() {
    return (
        <Link className="rm-brand" href="/admin" aria-label="Rustmin home">
            <svg className="rm-brand__mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <defs>
                    <linearGradient id="rm-mark" x1="0" y1="0" x2="32" y2="32">
                        <stop stopColor="#ff5fa8" />
                        <stop offset="1" stopColor="#8b5cf6" />
                    </linearGradient>
                </defs>
                <path d="M16 2.5 27.7 9.25v13.5L16 29.5 4.3 22.75V9.25z" stroke="url(#rm-mark)" strokeWidth="2.4" strokeLinejoin="round" />
                <path d="M11.5 22V10.5h5.2a3.6 3.6 0 0 1 0 7.2h-5.2M16.5 17.7 21 22" stroke="url(#rm-mark)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="rm-brand__text">rustmin</span>
        </Link>
    );
}
