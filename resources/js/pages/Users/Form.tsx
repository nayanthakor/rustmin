import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { ErrorSummary, Field, InputGroup, PageHead } from '@/components/ui';
import type { Option } from '@/types';

import type { UserRow } from './Index';

interface Props {
    /** `null` when creating. */
    user: UserRow | null;
    default_role?: number;
    /** Editing your own account: role and status are locked. */
    is_self: boolean;
    roles: (Option<number> & { system: boolean })[];
    statuses: Option<string>[];
}

export default function UserForm({ user, default_role, is_self, roles, statuses }: Props) {
    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        password: '',
        role_id: user?.role_id ?? default_role ?? roles[0]?.value ?? 0,
        team: user?.team ?? '',
        note: user?.note ?? '',
        status: user?.status ?? 'invited',
        two_factor: user?.two_factor ?? false,
    });
    const { data, setData, errors } = form;
    const invalid = (field: keyof typeof errors) => (errors[field] ? ' is-invalid' : '');

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (user) form.put(`/admin/users/${user.id}`, { preserveScroll: true });
        else form.post('/admin/users', { preserveScroll: true });
    };

    return (
        <>
            <Head title={user ? 'Edit user' : 'New user'} />
            <PageHead
                title={user?.name ?? 'New user'}
                lead={user ? "Update this account's profile, role and access." : 'Create an account and choose what they can access.'}
                crumbs={[{ label: 'Users', href: '/admin/users' }, { label: user ? 'Edit' : 'New' }]}
            />

            <ErrorSummary errors={errors} />

            <form className="rm-grid rm-grid--aside" onSubmit={submit} noValidate>
                <div className="rm-card">
                    <div className="rm-card__head">
                        <div className="rm-card__title">Profile</div>
                    </div>
                    <div className="rm-form">
                        <Field id="name" label="Full name" error={errors.name}>
                            <input className={`rm-input${invalid('name')}`} id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder="Ava Moreno" autoComplete="off" />
                        </Field>
                        <Field id="email" label="Email" error={errors.email}>
                            <InputGroup icon="mail">
                                <input className={`rm-input${invalid('email')}`} id="email" type="email" value={data.email} onChange={(e) => setData('email', e.target.value)} placeholder="name@company.com" autoComplete="off" />
                            </InputGroup>
                        </Field>
                        <Field id="password" label={user ? 'New password' : 'Password'} error={errors.password}>
                            <InputGroup icon="lock">
                                <input
                                    className={`rm-input${invalid('password')}`}
                                    id="password"
                                    type="password"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    placeholder={user ? 'Leave blank to keep the current password' : 'At least 8 characters'}
                                    autoComplete="new-password"
                                />
                            </InputGroup>
                        </Field>
                        <div className="rm-grid rm-grid--2">
                            <Field id="role" label="Role" error={errors.role_id} help={is_self ? "You can't change your own role." : undefined}>
                                <select
                                    className={`rm-select${invalid('role_id')}`}
                                    id="role"
                                    value={data.role_id}
                                    onChange={(e) => setData('role_id', Number(e.target.value))}
                                    disabled={is_self}
                                    title={is_self ? "You can't change your own role" : undefined}
                                >
                                    {roles.map((r) => (
                                        <option key={r.value} value={r.value}>
                                            {r.label}
                                            {r.system ? ' (system)' : ''}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field id="team" label="Team" error={errors.team}>
                                <input className={`rm-input${invalid('team')}`} id="team" value={data.team} onChange={(e) => setData('team', e.target.value)} placeholder="e.g. Content" list="teams" />
                                <datalist id="teams">
                                    <option>Content</option>
                                    <option>Commerce</option>
                                    <option>Operations</option>
                                </datalist>
                            </Field>
                        </div>
                        <Field id="note" label="Internal note" error={errors.note}>
                            <textarea className={`rm-textarea${invalid('note')}`} id="note" value={data.note} onChange={(e) => setData('note', e.target.value)} placeholder="Only admins can see this." />
                        </Field>
                    </div>
                </div>

                <div className="rm-stack" style={{ gap: 20 }}>
                    <div className="rm-card">
                        <div className="rm-card__head">
                            <div className="rm-card__title">Status</div>
                        </div>
                        <div className="rm-stack" style={{ gap: 14 }}>
                            {statuses.map((s) => (
                                <label key={s.value} className="rm-check">
                                    <input type="radio" name="status" value={s.value} checked={data.status === s.value} onChange={() => setData('status', s.value)} disabled={is_self} /> {s.label}
                                </label>
                            ))}
                            {is_self && <span className="rm-help">You can't deactivate your own account.</span>}
                        </div>
                        {errors.status && <span className="rm-error">{errors.status}</span>}
                    </div>
                    <div className="rm-card">
                        <div className="rm-card__head">
                            <div className="rm-card__title">Security</div>
                        </div>
                        <label className="rm-switch">
                            <input type="checkbox" checked={data.two_factor} onChange={(e) => setData('two_factor', e.target.checked)} /> Require two-factor auth
                        </label>
                    </div>
                    <div className="rm-form-actions">
                        <Link className="rm-btn rm-btn--ghost" href="/admin/users">
                            Cancel
                        </Link>
                        <button className="rm-btn rm-btn--primary" type="submit" disabled={form.processing}>
                            {user ? 'Save changes' : 'Create user'}
                        </button>
                    </div>
                </div>
            </form>
        </>
    );
}
