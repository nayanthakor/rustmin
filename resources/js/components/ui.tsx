/** Small presentational pieces shared by pages. */
import { Link } from '@inertiajs/react';
import { type ReactNode, useState } from 'react';

import type { Tone } from '@/types';

import { Icon, type IconName } from './Icon';

export interface Crumb {
    label: string;
    href?: string;
}

/** Page title block: breadcrumbs, heading, lead text and actions on the right. */
export function PageHead({ title, lead, crumbs, children }: { title: ReactNode; lead?: ReactNode; crumbs?: Crumb[]; children?: ReactNode }) {
    return (
        <div className="rm-page-head">
            <div>
                {crumbs && (
                    <nav className="rm-breadcrumb">
                        <Link href="/admin">Dashboard</Link>
                        {crumbs.map((crumb) => (
                            <span key={crumb.label}>{crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : crumb.label}</span>
                        ))}
                    </nav>
                )}
                <h1>{title}</h1>
                {lead && <p>{lead}</p>}
            </div>
            {children}
        </div>
    );
}

export function IconTile({ icon, tone, size, iconSize, style }: { icon: IconName | (string & {}); tone: Tone; size?: number; iconSize?: 'sm' | 'lg'; style?: React.CSSProperties }) {
    return (
        <span className={`rm-icon-tile rm-tone-${tone}`} style={size ? { width: size, height: size, ...style } : style}>
            <Icon name={icon} size={iconSize} />
        </span>
    );
}

export function Badge({ tone, soft = true, dot, children, style }: { tone: Tone; soft?: boolean; dot?: boolean; children: ReactNode; style?: React.CSSProperties }) {
    return (
        <span className={`rm-badge${soft ? ' rm-badge--soft' : ''}${dot ? ' rm-badge--dot' : ''} rm-tone-${tone}`} style={style}>
            {children}
        </span>
    );
}

export function Progress({ pct, tone, small }: { pct: number; tone: Tone; small?: boolean }) {
    return (
        <div className={`rm-progress${small ? ' rm-progress--sm' : ''} rm-tone-${tone}`}>
            <div className="rm-progress__bar" style={{ '--_pct': `${pct}%` } as React.CSSProperties} />
        </div>
    );
}

const ALERT_ICON: Record<string, IconName> = { red: 'alert', green: 'check-circle', orange: 'shield', violet: 'info' };

/** A callout. `tone` picks the colour (default: brand); `dismissible` adds a close button. */
export function Alert({ tone, icon, title, children, dismissible, grow, className, style }: {
    tone?: 'red' | 'green' | 'orange' | 'violet';
    icon?: IconName;
    title?: ReactNode;
    children?: ReactNode;
    dismissible?: boolean;
    /** Let the body fill the row, e.g. when an action follows it. */
    grow?: boolean;
    className?: string;
    style?: React.CSSProperties;
}) {
    const [open, setOpen] = useState(true);
    if (!open) return null;
    return (
        <div className={`rm-alert ${className ?? ''}`} style={{ ...(tone ? ({ '--_c': `var(--rm-${tone})` } as React.CSSProperties) : {}), ...style }}>
            <Icon name={icon ?? (tone ? ALERT_ICON[tone] : 'info')} />
            <div className={grow ? 'rm-grow' : undefined}>
                {title && <strong>{title}</strong>}
                {children}
            </div>
            {dismissible && (
                <button className="rm-alert__close" type="button" onClick={() => setOpen(false)} aria-label="Dismiss">
                    <Icon name="x" size="sm" />
                </button>
            )}
        </div>
    );
}

/** A labelled form field with its validation error. */
export function Field({ id, label, error, help, children }: { id?: string; label: ReactNode; error?: string; help?: ReactNode; children: ReactNode }) {
    return (
        <div className="rm-field">
            {id ? (
                <label className="rm-label" htmlFor={id}>
                    {label}
                </label>
            ) : (
                <span className="rm-label">{label}</span>
            )}
            {children}
            {help && <span className="rm-help">{help}</span>}
            {error && <span className="rm-error">{error}</span>}
        </div>
    );
}

/** An input with a leading icon. */
export function InputGroup({ icon, children }: { icon: IconName; children: ReactNode }) {
    return (
        <div className="rm-input-group">
            <Icon name={icon} />
            {children}
        </div>
    );
}

/** "Please fix N fields" summary above a form. */
export function ErrorSummary({ errors, message }: { errors: Record<string, string | undefined>; message?: ReactNode }) {
    const count = Object.values(errors).filter(Boolean).length;
    if (!count) return null;
    return (
        <Alert tone="red" title={`Please fix ${count} field${count === 1 ? '' : 's'}`} style={{ marginBottom: 20 }}>
            {message ?? 'The highlighted fields need your attention.'}
        </Alert>
    );
}

export function plural(n: number, one: string, many = `${one}s`) {
    return `${n} ${n === 1 ? one : many}`;
}

/** Join class names, skipping falsy values. */
export function cx(...names: (string | false | null | undefined)[]) {
    return names.filter(Boolean).join(' ');
}
