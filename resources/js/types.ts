/** Colour tones understood by every coloured component (`rm-tone-*`). */
export type Tone = 'pink' | 'violet' | 'indigo' | 'orange' | 'green' | 'red' | 'yellow' | 'mix' | 'gray';

export type ToastTone = 'green' | 'red' | 'info';

/** The signed-in user, as `HandleInertiaRequests::share` sends it. */
export interface AuthUser {
    id: number;
    name: string;
    first_name: string;
    email: string;
    initials: string;
    role: string;
    role_tone: Tone;
    system: boolean;
}

export interface Notification {
    text: string;
    when: string;
    icon: string;
    tone: Tone;
    href: string;
}

/** Props every page receives (see `src/http/middleware.rs`). */
export interface SharedProps {
    [key: string]: unknown;
    app_name: string;
    auth: { user: AuthUser; can: Record<string, boolean> } | null;
    nav: { users: number } | null;
    notifications: Notification[];
    /** Session flashes from redirects that run before Inertia (sign-out, deactivated account). */
    status: string | null;
    error: string | null;
}

/** A paginator as `laravel::pagination` serializes it. */
export interface Paginated<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    from: number | null;
    to: number | null;
    total: number;
    last_page: number;
    current_page: number;
}

export interface Option<V = string | number> {
    value: V;
    label: string;
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: SharedProps;
        flashDataType: { toast?: { message: string; tone: ToastTone } };
    }
}
