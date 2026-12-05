import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { Alert, Badge, Field, IconTile, PageHead, plural } from '@/components/ui';
import type { Tone } from '@/types';

interface Permission {
    key: string;
    label: string;
    routes: string[];
}

interface Group {
    key: string;
    label: string;
    description: string;
    icon: string;
    permissions: Permission[];
}

interface Props {
    /** `null` when creating. */
    role: { id: number; name: string; description: string | null; tone: Tone; system: boolean } | null;
    /** Keys the role holds (or the cloned role's, with `?from=`). */
    granted: string[];
    /** Keys the editor may hand out; the rest are locked. */
    grantable: string[];
    members: number;
    catalog: Group[];
    new_permissions: string[];
    tones: Tone[];
}

export default function RoleForm({ role, granted, grantable, members, catalog, new_permissions, tones }: Props) {
    const system = Boolean(role?.system);
    const form = useForm({
        name: role?.name ?? '',
        description: role?.description ?? '',
        tone: role?.tone ?? 'violet',
        // Locked keys the role already holds stay in the list, so saving never drops them.
        permissions: granted,
    });
    const { data, setData, errors } = form;
    const isLocked = (key: string) => system || !grantable.includes(key);
    const isOn = (key: string) => system || data.permissions.includes(key);

    const toggle = (key: string, on: boolean) =>
        setData('permissions', on ? [...data.permissions, key] : data.permissions.filter((k) => k !== key));

    /** "All" toggles the group's permissions the editor may change. */
    const toggleGroup = (group: Group, on: boolean) => {
        const keys = group.permissions.map((p) => p.key).filter((k) => !isLocked(k));
        const rest = data.permissions.filter((k) => !keys.includes(k));
        setData('permissions', on ? [...rest, ...keys] : rest);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (role) form.put(`/admin/roles/${role.id}`, { preserveScroll: true });
        else form.post('/admin/roles', { preserveScroll: true });
    };

    const hasErrors = Object.values(errors).some(Boolean);

    return (
        <>
            <Head title={role ? 'Edit role' : 'New role'} />
            <PageHead
                title={role?.name ?? 'New role'}
                lead={role ? `${plural(members, 'member')} ${members === 1 ? 'has' : 'have'} this role.` : 'Name the role, then choose what its members can do.'}
                crumbs={[{ label: 'Roles & permissions', href: '/admin/roles' }, { label: role ? 'Edit' : 'New' }]}
            />

            {hasErrors && (
                <Alert tone="red" title="Please fix the highlighted fields" style={{ marginBottom: 20 }}>
                    {errors.permissions}
                </Alert>
            )}

            <form className="rm-grid rm-grid--aside" onSubmit={submit} noValidate>
                <div className="rm-stack" style={{ gap: 20 }}>
                    <div className="rm-card">
                        <div className="rm-card__head">
                            <div>
                                <div className="rm-card__title">Permissions</div>
                                <div className="rm-card__sub">
                                    {system ? 'The system role always has every permission.' : "Detected from the app's routes and grouped by module. You can only grant permissions you have."}
                                </div>
                            </div>
                            {!system && <Badge tone="pink">{data.permissions.length} selected</Badge>}
                        </div>
                        <div className="rm-perm-groups">
                            {catalog.map((group) => {
                                const changeable = group.permissions.filter((p) => !isLocked(p.key));
                                const on = changeable.filter((p) => isOn(p.key)).length;
                                const all = system || (changeable.length > 0 && on === changeable.length);
                                return (
                                    <fieldset key={group.key} className="rm-perm-group">
                                        <legend className="rm-perm-group__head">
                                            <IconTile icon={group.icon} tone="gray" iconSize="sm" />
                                            <span>
                                                <strong>{group.label}</strong>
                                                <small>{group.description}</small>
                                            </span>
                                            <label className="rm-check rm-perm-group__all">
                                                <input
                                                    type="checkbox"
                                                    checked={all}
                                                    disabled={system || changeable.length === 0}
                                                    ref={(el) => {
                                                        if (el) el.indeterminate = !system && on > 0 && on < changeable.length;
                                                    }}
                                                    onChange={(e) => toggleGroup(group, e.target.checked)}
                                                    aria-label={`All ${group.label} permissions`}
                                                />{' '}
                                                All
                                            </label>
                                        </legend>
                                        <div className="rm-perm-group__items">
                                            {group.permissions.map((p) => {
                                                const locked = isLocked(p.key);
                                                return (
                                                    <label
                                                        key={p.key}
                                                        className={`rm-perm${locked ? ' is-locked' : ''}`}
                                                        title={locked && !system ? "You don't have this permission, so you can't grant it" : undefined}
                                                    >
                                                        <input type="checkbox" checked={isOn(p.key)} disabled={locked} onChange={(e) => toggle(p.key, e.target.checked)} />
                                                        <span>{p.label}</span>
                                                        {new_permissions.includes(p.key) && <span className="rm-badge rm-badge--soft rm-tone-violet rm-perm__new">New</span>}
                                                        <code>{p.key}</code>
                                                        <small className="rm-perm__routes">
                                                            {p.routes.map((r, i) => (
                                                                <span key={r}>
                                                                    {i > 0 && <br />}
                                                                    {r}
                                                                </span>
                                                            ))}
                                                        </small>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </fieldset>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="rm-stack" style={{ gap: 20 }}>
                    <div className="rm-card">
                        <div className="rm-card__head">
                            <div className="rm-card__title">Details</div>
                        </div>
                        <div className="rm-form">
                            <Field id="name" label="Name" error={errors.name}>
                                <input
                                    className={`rm-input${errors.name ? ' is-invalid' : ''}`}
                                    id="name"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. Accountant"
                                    maxLength={60}
                                    autoComplete="off"
                                />
                            </Field>
                            <Field id="description" label="Description" error={errors.description}>
                                <textarea
                                    className={`rm-textarea${errors.description ? ' is-invalid' : ''}`}
                                    id="description"
                                    rows={3}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="What is this role for?"
                                />
                            </Field>
                            <Field label="Colour" error={errors.tone}>
                                <div className="rm-tone-picker">
                                    {tones.map((tone) => (
                                        <label key={tone} className={`rm-tone-picker__item rm-tone-${tone}`} title={tone[0].toUpperCase() + tone.slice(1)}>
                                            <input type="radio" name="tone" value={tone} checked={data.tone === tone} onChange={() => setData('tone', tone)} aria-label={tone} />
                                            <span />
                                        </label>
                                    ))}
                                </div>
                            </Field>
                        </div>
                    </div>
                    <div className="rm-form-actions">
                        <Link className="rm-btn rm-btn--ghost" href="/admin/roles">
                            Cancel
                        </Link>
                        <button className="rm-btn rm-btn--primary" type="submit" disabled={form.processing}>
                            {role ? 'Save role' : 'Create role'}
                        </button>
                    </div>
                </div>
            </form>
        </>
    );
}
