import { type ReactNode, useEffect, useId, useRef } from 'react';

import { Icon, type IconName } from './Icon';

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    /** Shown above the title, e.g. an icon tile. */
    media?: ReactNode;
    children?: ReactNode;
    /** Buttons, right-aligned under the content. */
    actions?: ReactNode;
}

/** A dialog that closes on Escape and backdrop click. Stays mounted so it can animate out. */
export function Modal({ open, onClose, title, media, children, actions }: ModalProps) {
    const titleId = useId();
    const dialog = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        dialog.current?.querySelector<HTMLElement>('input, button, [tabindex]')?.focus();
        const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    return (
        <div
            className={`rm-modal${open ? ' is-open' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-hidden={!open}
            onClick={(event) => event.target === event.currentTarget && onClose()}
        >
            <div ref={dialog} className="rm-modal__dialog rm-glass">
                {media}
                <h3 id={titleId}>{title}</h3>
                {children}
                {actions && (
                    <div className="rm-form-actions" style={{ marginTop: 22 }}>
                        {actions}
                    </div>
                )}
            </div>
        </div>
    );
}

interface ConfirmProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: ReactNode;
    message: ReactNode;
    confirmLabel: string;
    icon?: IconName;
    processing?: boolean;
}

/** A destructive-action confirmation. */
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel, icon = 'trash', processing }: ConfirmProps) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            media={
                <span className="rm-icon-tile rm-tone-red" style={{ width: 48, height: 48, marginBottom: 18 }}>
                    <Icon name={icon} />
                </span>
            }
            actions={
                <>
                    <button className="rm-btn rm-btn--ghost" type="button" onClick={onClose}>
                        Cancel
                    </button>
                    <button className="rm-btn rm-btn--danger" type="button" onClick={onConfirm} disabled={processing}>
                        {confirmLabel}
                    </button>
                </>
            }
        >
            <p>{message}</p>
        </Modal>
    );
}
