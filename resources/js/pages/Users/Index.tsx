import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import { Icon } from '@/components/Icon';
import { ConfirmDialog } from '@/components/Modal';
import { Tabs } from '@/components/Tabs';
import { Badge, IconTile, PageHead } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import type { Option, Paginated, Tone } from '@/types';

export interface UserRow {
    id: number;
    name: string;
    email: string;
    initials: string;
    role_id: number;
    role_label: string;
    role_tone: Tone;
    system: boolean;
    status: string;
    status_label: string;
    tone: Tone;
    team: string | null;
    note: string | null;
    two_factor: boolean;
    joined: string;
}

interface Filters {
    q: string | null;
    status: string | null;
    role: number | null;
}

interface Props {
    users: Paginated<UserRow>;
    stats: { total: number; active: number; pending: number; suspended: number };
    filters: Filters;
    filter_roles: Option<number>[];
    statuses: Option<string>[];
}

const BASE = '/admin/users';
const AVATAR_TONES: Tone[] = ['pink', 'violet', 'orange', 'indigo', 'green', 'mix'];

/** The list URL for a set of filters, dropping empty ones. */
function listUrl(filters: Partial<Filters>, path = BASE) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, String(value));
    const query = params.toString();
    return query ? `${path}?${query}` : path;
}

export default function UsersIndex({ users, stats, filters, filter_roles, statuses }: Props) {
    const { user: me, can } = useAuth();
    const [q, setQ] = useState(filters.q ?? '');
    const [selected, setSelected] = useState<number[]>([]);
    const [deleting, setDeleting] = useState<UserRow | null>(null);
    const [bulkOpen, setBulkOpen] = useState(false);
    const [processing, setProcessing] = useState(false);

    const visit = (next: Partial<Filters>) => router.get(listUrl({ ...filters, ...next }), {}, { preserveState: true, preserveScroll: true, replace: true });

    // Search as you type, debounced.
    const firstRun = useRef(true);
    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false;
            return;
        }
        const timer = setTimeout(() => visit({ q: q || null }), 300);
        return () => clearTimeout(timer);
    }, [q]);

    // A new page of results starts with nothing selected.
    useEffect(() => setSelected([]), [users]);

    const manageable = (u: UserRow) => me.system || !u.system;
    const selectable = users.data.filter((u) => can('users.delete') && manageable(u) && u.id !== me.id);
    const allSelected = selectable.length > 0 && selected.length === selectable.length;
    const toggle = (id: number) => setSelected((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));

    const destroy = () => {
        if (!deleting) return;
        router.delete(`${BASE}/${deleting.id}`, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                setDeleting(null);
            },
        });
    };

    const bulkDestroy = () => {
        router.post(`${BASE}/bulk-destroy`, { ids: selected }, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                setBulkOpen(false);
            },
        });
    };

    const filtered = Boolean(filters.q || filters.status || filters.role);

    return (
        <>
            <Head title="Users" />
            <PageHead title="Users" lead="Manage accounts, roles and access across your workspace." crumbs={[{ label: 'Users' }]}>
                <div className="rm-row">
                    {can('users.export') && (
                        // A plain link: the CSV is a download, not a page.
                        <a className="rm-btn" href={listUrl(filters, `${BASE}/export`)}>
                            <Icon name="download" />
                            Export CSV
                        </a>
                    )}
                    {can('users.create') && (
                        <Link className="rm-btn rm-btn--primary" href={`${BASE}/create`}>
                            <Icon name="plus" />
                            Add user
                        </Link>
                    )}
                </div>
            </PageHead>

            <div className="rm-grid rm-grid--4" style={{ marginBottom: 20 }}>
                {(
                    [
                        ['Total users', stats.total, 'users', 'pink'],
                        ['Active', stats.active, 'activity', 'green'],
                        ['Invited or pending', stats.pending, 'mail', 'orange'],
                        ['Suspended', stats.suspended, 'lock', 'red'],
                    ] as const
                ).map(([label, value, icon, tone]) => (
                    <div key={label} className="rm-card rm-stat-card">
                        <div className="rm-stat-card__top">
                            <IconTile icon={icon} tone={tone} />
                            <span className="rm-stat-card__label">{label}</span>
                        </div>
                        <div className="rm-stat-card__body">
                            <div className="rm-stat-card__value">{value}</div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="rm-card rm-card--flush">
                <div className="rm-toolbar">
                    <label className="rm-input-group rm-search">
                        <Icon name="search" />
                        <input className="rm-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email…" aria-label="Search users" />
                    </label>
                    <Tabs
                        active={filters.status ?? ''}
                        items={[
                            { key: '', label: 'All', href: listUrl({ ...filters, status: null }) },
                            ...statuses.map((s) => ({ key: s.value, label: s.label, href: listUrl({ ...filters, status: s.value }) })),
                        ]}
                    />
                    <div className="rm-grow" />
                    {can('users.delete') && (
                        <div className={`rm-bulkbar${selected.length ? ' is-visible' : ''}`}>
                            <span>
                                <strong>{selected.length}</strong> selected
                            </span>
                            <button className="rm-btn rm-btn--sm rm-btn--danger" type="button" onClick={() => setBulkOpen(true)}>
                                <Icon name="trash" size="sm" />
                                Delete
                            </button>
                        </div>
                    )}
                    <select
                        className="rm-select rm-select--sm"
                        style={{ width: 160 }}
                        aria-label="Filter by role"
                        value={filters.role ?? ''}
                        onChange={(e) => visit({ role: e.target.value ? Number(e.target.value) : null })}
                    >
                        <option value="">All roles</option>
                        {filter_roles.map((r) => (
                            <option key={r.value} value={r.value}>
                                {r.label}
                            </option>
                        ))}
                    </select>
                </div>

                {users.data.length ? (
                    <>
                        <div className="rm-table-wrap">
                            <table className="rm-table">
                                <thead>
                                    <tr>
                                        <th style={{ width: 44 }}>
                                            {can('users.delete') && (
                                                <label className="rm-check">
                                                    <input
                                                        type="checkbox"
                                                        checked={allSelected}
                                                        ref={(el) => {
                                                            if (el) el.indeterminate = selected.length > 0 && !allSelected;
                                                        }}
                                                        onChange={() => setSelected(allSelected ? [] : selectable.map((u) => u.id))}
                                                        aria-label="Select all on this page"
                                                    />
                                                </label>
                                            )}
                                        </th>
                                        <th>User</th>
                                        <th>Role</th>
                                        <th className="rm-hide-sm">Team</th>
                                        <th>Status</th>
                                        <th className="rm-hide-sm">Joined</th>
                                        <th className="rm-text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.data.map((u) => {
                                        const isMe = u.id === me.id;
                                        const canDelete = can('users.delete') && manageable(u) && !isMe;
                                        return (
                                            <tr key={u.id} className={selected.includes(u.id) ? 'is-selected' : undefined}>
                                                <td>
                                                    {canDelete && (
                                                        <label className="rm-check">
                                                            <input type="checkbox" checked={selected.includes(u.id)} onChange={() => toggle(u.id)} aria-label={`Select ${u.name}`} />
                                                        </label>
                                                    )}
                                                </td>
                                                <td>
                                                    <div className="rm-cell-user">
                                                        <span className={`rm-avatar rm-tone-${AVATAR_TONES[u.id % 6]}`}>{u.initials}</span>
                                                        <div>
                                                            {u.name}
                                                            {u.two_factor && (
                                                                <>
                                                                    {' '}
                                                                    <Icon name="shield" size="sm" label="Two-factor on" style={{ display: 'inline', verticalAlign: -2, color: 'var(--rm-green)' }} />
                                                                </>
                                                            )}
                                                            {isMe && (
                                                                <>
                                                                    {' '}
                                                                    <Badge tone="gray" style={{ fontSize: 11 }}>
                                                                        You
                                                                    </Badge>
                                                                </>
                                                            )}
                                                            <small>{u.email}</small>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    <Badge tone={u.role_tone}>{u.role_label}</Badge>
                                                </td>
                                                <td className="rm-muted rm-hide-sm">{u.team ?? '—'}</td>
                                                <td>
                                                    <Badge tone={u.tone} dot>
                                                        {u.status_label}
                                                    </Badge>
                                                </td>
                                                <td className="rm-muted rm-hide-sm">{u.joined}</td>
                                                <td className="rm-cell-actions">
                                                    {can('users.update') && manageable(u) && (
                                                        <Link className="rm-icon-btn rm-icon-btn--sm" href={`${BASE}/${u.id}/edit`} aria-label={`Edit ${u.name}`}>
                                                            <Icon name="edit" size="sm" />
                                                        </Link>
                                                    )}
                                                    {canDelete && (
                                                        <button className="rm-icon-btn rm-icon-btn--sm" type="button" onClick={() => setDeleting(u)} aria-label={`Delete ${u.name}`}>
                                                            <Icon name="trash" size="sm" />
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <div className="rm-table-foot">
                            <span>
                                Showing {users.from}–{users.to} of {users.total}
                            </span>
                            {users.last_page > 1 && (
                                <nav className="rm-pagination" aria-label="Pagination">
                                    {users.links.map((link, i) =>
                                        link.url ? (
                                            <Link
                                                key={i}
                                                href={link.url}
                                                preserveScroll
                                                className={link.active ? 'is-active' : undefined}
                                                aria-current={link.active ? 'page' : undefined}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        ) : (
                                            <a key={i} aria-disabled="true" style={{ opacity: 0.4, pointerEvents: 'none' }} dangerouslySetInnerHTML={{ __html: link.label }} />
                                        ),
                                    )}
                                </nav>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="rm-empty">
                        <IconTile icon="users" tone="gray" iconSize="lg" />
                        <strong style={{ color: 'var(--rm-text)' }}>No users found</strong>
                        <span>{filtered ? 'Try a different search or clear the filters.' : 'Add your first user to get started.'}</span>
                        {filtered ? (
                            <Link className="rm-btn rm-btn--sm" href={BASE} onClick={() => setQ('')}>
                                Clear filters
                            </Link>
                        ) : (
                            can('users.create') && (
                                <Link className="rm-btn rm-btn--primary rm-btn--sm" href={`${BASE}/create`}>
                                    Add user
                                </Link>
                            )
                        )}
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={deleting !== null}
                onClose={() => setDeleting(null)}
                onConfirm={destroy}
                processing={processing}
                title={`Delete ${deleting?.name ?? 'this user'}?`}
                message="Their account and sessions are removed at once. This can't be undone."
                confirmLabel="Delete user"
            />
            <ConfirmDialog
                open={bulkOpen}
                onClose={() => setBulkOpen(false)}
                onConfirm={bulkDestroy}
                processing={processing}
                title={`Delete ${selected.length === 1 ? 'the selected user' : `${selected.length} users`}?`}
                message="Every selected account is removed at once. This can't be undone."
                confirmLabel="Delete users"
            />
        </>
    );
}
