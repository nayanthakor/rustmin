import { Head, Link, router } from '@inertiajs/react';
import { Fragment, useState } from 'react';

import { Icon } from '@/components/Icon';
import { ConfirmDialog } from '@/components/Modal';
import { Badge, IconTile, PageHead, plural, Progress } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import type { Tone } from '@/types';

interface RoleCard {
    id: number;
    name: string;
    description: string | null;
    tone: Tone;
    system: boolean;
    members: number;
    faces: { initials: string; name: string }[];
    granted: number;
    editable: boolean;
    deletable: boolean;
}

interface MatrixGroup {
    label: string;
    icon: string;
    rows: { label: string; key: string; routes: string[]; new: boolean; grants: boolean[] }[];
}

interface Props {
    roles: RoleCard[];
    matrix: MatrixGroup[];
    total_permissions: number;
    new_permissions: string[];
    stale_permissions: string[];
}

function DetectionNotice({ fresh, stale }: { fresh: string[]; stale: string[] }) {
    const them = fresh.length === 1 ? 'it' : 'them';
    return (
        <div className="rm-alert rm-detect" style={{ '--_c': 'var(--rm-violet)', marginBottom: 20 } as React.CSSProperties}>
            <Icon name="info" />
            <div className="rm-grow">
                {fresh.length > 0 && (
                    <>
                        <strong>{plural(fresh.length, 'new permission')} detected from routes</strong>
                        <span>
                            {fresh.map((key) => (
                                <code key={key} className="rm-matrix__key" style={{ margin: '0 4px 0 0' }}>
                                    {key}
                                </code>
                            ))}
                            Only administrators have {them} until you grant {them} to a role.
                        </span>
                    </>
                )}
                {stale.length > 0 && (
                    <>
                        <strong style={fresh.length ? { marginTop: 8 } : undefined}>{plural(stale.length, 'permission')} no longer match a route</strong>
                        <span>
                            {stale.map((key) => (
                                <code key={key} className="rm-matrix__key" style={{ margin: '0 4px 0 0', textDecoration: 'line-through' }}>
                                    {key}
                                </code>
                            ))}
                            They grant nothing; reviewing removes them from roles.
                        </span>
                    </>
                )}
            </div>
            <Link className="rm-btn rm-btn--sm" href="/admin/roles/review" method="post" as="button" preserveScroll>
                <Icon name="check" size="sm" />
                Mark as reviewed
            </Link>
        </div>
    );
}

export default function RolesIndex({ roles, matrix, total_permissions, new_permissions, stale_permissions }: Props) {
    const { can } = useAuth();
    const [deleting, setDeleting] = useState<RoleCard | null>(null);
    const [processing, setProcessing] = useState(false);

    const destroy = () => {
        if (!deleting) return;
        router.delete(`/admin/roles/${deleting.id}`, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                setDeleting(null);
            },
        });
    };

    return (
        <>
            <Head title="Roles & permissions" />
            <PageHead
                title="Roles & permissions"
                lead="Each user has one role; a role is a set of permissions. Changes apply on the member's next request."
                crumbs={[{ label: 'Roles & permissions' }]}
            >
                {can('roles.create') && (
                    <Link className="rm-btn rm-btn--primary" href="/admin/roles/create">
                        <Icon name="plus" />
                        New role
                    </Link>
                )}
            </PageHead>

            {(new_permissions.length > 0 || stale_permissions.length > 0) && can('roles.update') && <DetectionNotice fresh={new_permissions} stale={stale_permissions} />}

            <section className="rm-grid rm-grid--3" aria-label="Roles">
                {roles.map((r) => (
                    <article key={r.id} className="rm-card rm-stack rm-role-card" style={{ gap: 16 }}>
                        <div className="rm-row rm-between">
                            <IconTile icon="shield" tone={r.tone} />
                            <div className="rm-row" style={{ gap: 6 }}>
                                {r.system && <Badge tone={r.tone}>System</Badge>}
                                <Badge tone="gray">{plural(r.members, 'member')}</Badge>
                            </div>
                        </div>
                        <div>
                            <div className="rm-card__title">{r.name}</div>
                            <div className="rm-card__sub">{r.description || 'No description'}</div>
                        </div>
                        <div>
                            <div className="rm-row rm-between" style={{ fontSize: 12.5, color: 'var(--rm-muted)', marginBottom: 6 }}>
                                <span>Permissions</span>
                                <span>
                                    {r.granted} / {total_permissions}
                                </span>
                            </div>
                            <Progress pct={Math.round((r.granted * 100) / Math.max(1, total_permissions))} tone={r.tone} small />
                        </div>
                        <div className="rm-row rm-between" style={{ marginTop: 'auto' }}>
                            <div className="rm-avatar-stack">
                                {r.faces.map((f) => (
                                    <span key={f.name} className={`rm-avatar rm-avatar--sm rm-tone-${r.tone}`} title={f.name}>
                                        {f.initials}
                                    </span>
                                ))}
                                {r.members > 4 && <span className="rm-avatar rm-avatar--sm rm-tone-gray">+{r.members - 4}</span>}
                            </div>
                            <div className="rm-row" style={{ gap: 6 }}>
                                {can('users.view') && r.members > 0 && (
                                    <Link className="rm-icon-btn rm-icon-btn--sm" href={`/admin/users?role=${r.id}`} aria-label={`View members of ${r.name}`} data-tip="Members">
                                        <Icon name="users" size="sm" />
                                    </Link>
                                )}
                                {can('roles.create') && !r.system && (
                                    <Link className="rm-icon-btn rm-icon-btn--sm" href={`/admin/roles/create?from=${r.id}`} aria-label={`Duplicate ${r.name}`}>
                                        <Icon name="copy" size="sm" />
                                    </Link>
                                )}
                                {can('roles.update') && r.editable && (
                                    <Link className="rm-icon-btn rm-icon-btn--sm" href={`/admin/roles/${r.id}/edit`} aria-label={`Edit ${r.name}`}>
                                        <Icon name="edit" size="sm" />
                                    </Link>
                                )}
                                {can('roles.delete') && r.deletable && (
                                    <button className="rm-icon-btn rm-icon-btn--sm" type="button" onClick={() => setDeleting(r)} aria-label={`Delete ${r.name}`}>
                                        <Icon name="trash" size="sm" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </article>
                ))}
            </section>

            <article className="rm-card rm-card--flush rm-section" id="matrix">
                <div className="rm-card__head" style={{ padding: '20px 20px 0' }}>
                    <div>
                        <div className="rm-card__title">Permission matrix</div>
                        <div className="rm-card__sub">Detected from the app's routes — a new route adds its permission here automatically. Edit a role to change it.</div>
                    </div>
                </div>
                <div className="rm-table-wrap" style={{ marginTop: 14 }}>
                    <table className="rm-table rm-matrix">
                        <thead>
                            <tr>
                                <th>Permission</th>
                                {roles.map((r) => (
                                    <th key={r.id}>
                                        <Badge tone={r.tone} dot>
                                            {r.name}
                                        </Badge>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {matrix.map((group) => (
                                <Fragment key={group.label}>
                                    <tr className="rm-matrix__group">
                                        <td colSpan={roles.length + 1}>
                                            <Icon name={group.icon} size="sm" />
                                            {group.label}
                                        </td>
                                    </tr>
                                    {group.rows.map((p) => (
                                        <tr key={p.key}>
                                            <td title={p.routes.join('\n')}>
                                                <span className="rm-matrix__perm">{p.label}</span>
                                                <code className="rm-matrix__key">{p.key}</code>
                                                {p.new && (
                                                    <>
                                                        {' '}
                                                        <Badge tone="violet" style={{ marginLeft: 6 }}>
                                                            New
                                                        </Badge>
                                                    </>
                                                )}
                                            </td>
                                            {p.grants.map((granted, i) => (
                                                <td key={i}>
                                                    {granted ? (
                                                        <span className="rm-grant is-on" role="img" aria-label="Granted">
                                                            <Icon name="check" />
                                                        </span>
                                                    ) : (
                                                        <span className="rm-grant" role="img" aria-label="Not granted" />
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="rm-table-foot">
                    <span>The system role always has every permission, including ones from routes added later. Hover a permission to see its routes.</span>
                </div>
            </article>

            <ConfirmDialog
                open={deleting !== null}
                onClose={() => setDeleting(null)}
                onConfirm={destroy}
                processing={processing}
                title={`Delete the ${deleting?.name ?? ''} role?`}
                message="Roles with members can't be deleted; move the members to another role first."
                confirmLabel="Delete role"
            />
        </>
    );
}
