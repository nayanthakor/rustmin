import { Link, router, usePage } from '@inertiajs/react';
import { type FormEvent, Fragment, type ReactNode, useEffect, useRef, useState } from 'react';

import { Dropdown } from '@/components/Dropdown';
import { Brand, Icon, type IconName } from '@/components/Icon';
import { Toaster } from '@/components/Toaster';
import { Progress } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { toggleSidebar, toggleTheme, useSidebarCollapsed } from '@/lib/prefs';

interface NavItem {
    label: string;
    href: string;
    icon: IconName;
    /** Hidden from users without this permission. */
    perm?: string;
    badge?: number;
}

/** The sidebar. Add an entry here when you add a page; sections with no visible items hide. */
function navigation(counts: { users: number } | null): { title: string; items: NavItem[] }[] {
    return [
        { title: 'Overview', items: [{ label: 'Dashboard', href: '/admin', icon: 'dashboard', perm: 'dashboard.view' }] },
        {
            title: 'Management',
            items: [
                { label: 'Users', href: '/admin/users', icon: 'users', perm: 'users.view', badge: counts?.users },
                { label: 'Roles & permissions', href: '/admin/roles', icon: 'shield', perm: 'roles.view' },
                { label: 'Activity log', href: '/admin/activity', icon: 'activity', perm: 'activity.view' },
            ],
        },
        {
            title: 'System',
            items: [
                { label: 'Settings', href: '/admin/settings', icon: 'settings', perm: 'settings.view' },
                { label: 'UI components', href: '/admin/components', icon: 'components' },
            ],
        },
    ];
}

/** `/admin` matches only itself; other items also match their sub-pages. */
function isActive(href: string, url: string) {
    const path = url.split('?')[0];
    return href === '/admin' ? path === '/admin' : path === href || path.startsWith(`${href}/`);
}

function Sidebar() {
    const { url, props } = usePage();
    const { can } = useAuth();
    const collapsed = useSidebarCollapsed();

    return (
        <aside className="rm-sidebar" id="rm-sidebar" aria-label="Main navigation">
            <div className="rm-sidebar__head">
                <Brand />
                <button
                    className="rm-icon-btn rm-icon-btn--sm rm-icon-btn--plain rm-sidebar-collapse"
                    type="button"
                    onClick={toggleSidebar}
                    aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    aria-expanded={!collapsed}
                >
                    <Icon name="sidebar" />
                </button>
            </div>
            <nav className="rm-sidebar__nav">
                {navigation(props.nav).map((section) => {
                    const items = section.items.filter((item) => !item.perm || can(item.perm));
                    if (!items.length) return null;
                    return (
                        <Fragment key={section.title}>
                            <div className="rm-nav-section">{section.title}</div>
                            {items.map((item) => {
                                const active = isActive(item.href, url);
                                return (
                                    <Link
                                        key={item.href}
                                        className={`rm-nav-item${active ? ' is-active' : ''}`}
                                        href={item.href}
                                        data-tip={item.label}
                                        aria-current={active ? 'page' : undefined}
                                        prefetch
                                    >
                                        <Icon name={item.icon} />
                                        <span className="rm-nav-item__label">{item.label}</span>
                                        {item.badge ? <span className="rm-badge rm-badge--soft rm-tone-pink rm-nav-item__badge">{item.badge}</span> : null}
                                    </Link>
                                );
                            })}
                        </Fragment>
                    );
                })}
            </nav>
            <div className="rm-sidebar__foot">
                <div className="rm-sidebar__card">
                    <strong>Storage</strong>
                    46 GB of 100 GB used
                    <Progress pct={46} tone="pink" small />
                </div>
                <a className="rm-nav-item" href="https://github.com/nayanthakor/rustmin#readme" data-tip="Help & docs" style={{ marginTop: 8 }} target="_blank" rel="noreferrer">
                    <Icon name="help" />
                    <span className="rm-nav-item__label">Help &amp; docs</span>
                </a>
            </div>
        </aside>
    );
}

function Header({ onOpenNav, navOpen }: { onOpenNav: () => void; navOpen: boolean }) {
    const { props } = usePage();
    const { user, can } = useAuth();
    const search = useRef<HTMLInputElement>(null);

    // Ctrl/Cmd+K or "/" focuses the search.
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement as HTMLElement | null)?.tagName ?? '');
            if ((event.key === 'k' && (event.ctrlKey || event.metaKey)) || (event.key === '/' && !typing)) {
                event.preventDefault();
                search.current?.focus();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    const onSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get('/admin/users', { q: search.current?.value || undefined });
    };

    return (
        <header className="rm-header">
            <button className="rm-icon-btn rm-menu-toggle" type="button" onClick={onOpenNav} aria-controls="rm-sidebar" aria-expanded={navOpen} aria-label="Open navigation">
                <Icon name="menu" />
            </button>
            <div className="rm-header__brand">
                <Brand />
            </div>
            <form className="rm-input-group rm-search" role="search" onSubmit={onSearch}>
                <Icon name="search" />
                <input ref={search} className="rm-input" type="search" name="q" placeholder="Search users, orders, settings…" aria-label="Search" />
                <kbd className="rm-kbd">Ctrl K</kbd>
            </form>
            <div className="rm-header__actions">
                <button className="rm-icon-btn" type="button" onClick={toggleTheme} aria-label="Toggle colour theme">
                    <Icon name="sun" className="rm-theme-icon-dark" />
                    <Icon name="moon" className="rm-theme-icon-light" />
                </button>
                <Dropdown
                    menuStyle={{ width: 340 }}
                    trigger={({ open, toggle }) => (
                        <button className="rm-icon-btn" type="button" onClick={toggle} aria-haspopup="true" aria-expanded={open} aria-label={`Notifications (${props.notifications.length} unread)`}>
                            <Icon name="bell" />
                            {props.notifications.length > 0 && <span className="rm-icon-btn__badge" />}
                        </button>
                    )}
                >
                    <div className="rm-dropdown__head">
                        Notifications{' '}
                        <Link className="rm-link" href="/admin/activity" style={{ fontSize: 13 }}>
                            View all
                        </Link>
                    </div>
                    {props.notifications.map((n) => (
                        <Link key={n.text} className="rm-dropdown__item" href={n.href}>
                            <span className={`rm-icon-tile rm-tone-${n.tone}`} style={{ width: 34, height: 34, borderRadius: 10 }}>
                                <Icon name={n.icon} size="sm" />
                            </span>
                            <span>
                                {n.text}
                                <small>{n.when}</small>
                            </span>
                        </Link>
                    ))}
                </Dropdown>
                <span className="rm-header__divider" />
                <Dropdown
                    trigger={({ open, toggle }) => (
                        <button className="rm-user-btn" type="button" onClick={toggle} aria-haspopup="true" aria-expanded={open} aria-label="Account menu">
                            <span className={`rm-avatar rm-tone-${user.role_tone}`}>{user.initials}</span>
                            <span className="rm-user-btn__text">
                                <span className="rm-user-btn__name">{user.name}</span>
                                <br />
                                <span className="rm-user-btn__role">{user.role}</span>
                            </span>
                            <Icon name="chevron-down" size="sm" className="rm-muted rm-hide-sm" />
                        </button>
                    )}
                >
                    <div className="rm-dropdown__label" style={{ padding: '8px 12px 10px', fontSize: 12.5, color: 'var(--rm-muted)' }}>
                        Signed in as
                        <br />
                        <strong style={{ color: 'var(--rm-text)' }}>{user.email}</strong>
                    </div>
                    {can('users.update') && (
                        <Link className="rm-dropdown__item" href={`/admin/users/${user.id}/edit`}>
                            <Icon name="user" />
                            My profile
                        </Link>
                    )}
                    {can('settings.view') && (
                        <Link className="rm-dropdown__item" href="/admin/settings">
                            <Icon name="settings" />
                            Settings
                        </Link>
                    )}
                    {can('activity.view') && (
                        <Link className="rm-dropdown__item" href="/admin/activity">
                            <Icon name="activity" />
                            Activity
                        </Link>
                    )}
                    <div className="rm-dropdown__sep" />
                    <Link className="rm-dropdown__item rm-dropdown__item--danger" href="/logout" method="post" as="button" style={{ width: '100%' }}>
                        <Icon name="logout" />
                        Sign out
                    </Link>
                </Dropdown>
            </div>
        </header>
    );
}

/** The admin shell. It persists across page visits, so the sidebar keeps its scroll and state. */
export default function AdminLayout({ children }: { children: ReactNode }) {
    const [navOpen, setNavOpen] = useState(false);

    // The off-canvas drawer (below 1100px) closes on navigation and Escape.
    useEffect(() => {
        document.body.classList.toggle('rm-nav-open', navOpen);
        if (!navOpen) return;
        const close = () => setNavOpen(false);
        const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
        document.addEventListener('keydown', onKey);
        const off = router.on('start', close);
        return () => {
            document.removeEventListener('keydown', onKey);
            off();
        };
    }, [navOpen]);

    return (
        <>
            <div className="rm-app">
                <Sidebar />
                <div className="rm-backdrop" aria-hidden="true" onClick={() => setNavOpen(false)} />
                <div className="rm-shell">
                    <Header navOpen={navOpen} onOpenNav={() => setNavOpen((open) => !open)} />
                    <main className="rm-main" id="main">
                        {children}
                    </main>
                    <footer className="rm-footer">
                        <span>© 2026 Rustmin · Built on Laravel for Rust</span>
                        <span>v0.1.0</span>
                    </footer>
                </div>
            </div>
            <Toaster />
        </>
    );
}
