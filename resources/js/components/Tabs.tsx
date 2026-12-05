import { Link } from '@inertiajs/react';
import { useLayoutEffect, useRef, useState } from 'react';

export interface TabItem {
    key: string;
    label: string;
    /** Render the tab as an Inertia link (e.g. a filter in the URL) instead of a button. */
    href?: string;
}

interface TabsProps {
    items: TabItem[];
    active: string;
    onChange?: (key: string) => void;
}

/** Segmented tabs with a liquid pill that slides to the active tab. */
export function Tabs({ items, active, onChange }: TabsProps) {
    const group = useRef<HTMLDivElement>(null);
    const [pill, setPill] = useState({ left: 0, width: 0 });

    useLayoutEffect(() => {
        const place = () => {
            const tab = group.current?.querySelector<HTMLElement>('.rm-tab.is-active');
            setPill(tab ? { left: tab.offsetLeft, width: tab.offsetWidth } : { left: 0, width: 0 });
        };
        place();
        const observer = new ResizeObserver(place);
        if (group.current) observer.observe(group.current);
        return () => observer.disconnect();
    }, [active, items]);

    return (
        <div ref={group} className="rm-tabs has-pill" role="tablist">
            <span className="rm-tabs__pill" style={{ width: pill.width, transform: `translateX(${pill.left}px)` }} />
            {items.map((item) => {
                const isActive = item.key === active;
                const props = {
                    className: `rm-tab${isActive ? ' is-active' : ''}`,
                    role: 'tab',
                    'aria-selected': isActive,
                };
                return item.href ? (
                    <Link key={item.key} {...props} href={item.href} preserveState preserveScroll style={{ display: 'inline-grid', placeItems: 'center' }}>
                        {item.label}
                    </Link>
                ) : (
                    <button key={item.key} {...props} type="button" onClick={() => onChange?.(item.key)}>
                        {item.label}
                    </button>
                );
            })}
        </div>
    );
}
