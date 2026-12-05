import { Head, Link } from '@inertiajs/react';

import { IconTile } from '@/components/ui';

const TITLES: Record<number, string> = {
    403: "You don't have access",
    404: 'Page not found',
    419: 'Page expired',
    429: 'Too many requests',
};

const MESSAGES: Record<number, string> = {
    403: "Your role doesn't include the permission this page needs. Ask an administrator if you think it should.",
    419: 'Your session expired. Go back, refresh, and try again.',
};

/** Rendered for every error on Inertia routes (`HandleInertiaRequests::error_page`). */
export default function Error({ error }: { error: { status: number; message: string } }) {
    const title = TITLES[error.status] ?? 'Something went wrong';
    return (
        <main className="rm-auth__card rm-glass" style={{ textAlign: 'center' }}>
            <Head title={title} />
            <IconTile
                icon={error.status === 403 ? 'lock' : 'alert'}
                tone={error.status === 403 ? 'red' : 'violet'}
                size={56}
                iconSize="lg"
                style={{ margin: '0 auto 18px' }}
            />
            <div className="rm-muted" style={{ fontSize: 13, letterSpacing: '.08em' }}>
                ERROR {error.status}
            </div>
            <h1>{title}</h1>
            <p>{MESSAGES[error.status] ?? error.message}</p>
            <div className="rm-row" style={{ justifyContent: 'center', gap: 10, marginTop: 8 }}>
                <button className="rm-btn" type="button" onClick={() => window.history.back()}>
                    Go back
                </button>
                <Link className="rm-btn rm-btn--primary" href="/admin">
                    Dashboard
                </Link>
            </div>
        </main>
    );
}
