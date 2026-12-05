import { removeToast, useToasts } from '@/lib/toast';

import { Icon } from './Icon';

const ICON = { green: 'check', red: 'x', info: 'info' } as const;

export function Toaster() {
    const toasts = useToasts();
    return (
        <div className="rm-toasts" aria-live="polite">
            {toasts.map((t) => (
                <div
                    key={t.id}
                    className={`rm-toast rm-glass${t.leaving ? ' is-leaving' : ''}`}
                    onAnimationEnd={() => t.leaving && removeToast(t.id)}
                >
                    <span className={`rm-icon-tile rm-tone-${t.tone}`} style={{ width: 32, height: 32, borderRadius: 10 }}>
                        <Icon name={ICON[t.tone]} size="sm" />
                    </span>
                    <span>{t.message}</span>
                </div>
            ))}
        </div>
    );
}
