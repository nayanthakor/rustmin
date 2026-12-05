import { router } from '@inertiajs/react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

interface DropdownProps {
    /** The trigger; call `toggle` from its onClick. */
    trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
    children: ReactNode;
    menuClassName?: string;
    menuStyle?: React.CSSProperties;
}

/** A menu that closes on outside click, Escape and navigation. */
export function Dropdown({ trigger, children, menuClassName, menuStyle }: DropdownProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onClick = (event: MouseEvent) => {
            if (!ref.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
        document.addEventListener('click', onClick);
        document.addEventListener('keydown', onKey);
        const off = router.on('start', () => setOpen(false));
        return () => {
            document.removeEventListener('click', onClick);
            document.removeEventListener('keydown', onKey);
            off();
        };
    }, [open]);

    return (
        <div ref={ref} className={`rm-dropdown${open ? ' is-open' : ''}`}>
            {trigger({ open, toggle: () => setOpen((o) => !o) })}
            <div className={`rm-dropdown__menu rm-glass ${menuClassName ?? ''}`} style={menuStyle}>
                {children}
            </div>
        </div>
    );
}
