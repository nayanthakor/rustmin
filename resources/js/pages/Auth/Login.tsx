import { Head, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { Brand } from '@/components/Icon';
import { Alert, Field, InputGroup } from '@/components/ui';

export default function Login() {
    const { status, error } = usePage().props;
    const form = useForm({ email: '', password: '', remember: false });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    };

    return (
        <main className="rm-auth__card rm-glass">
            <Head title="Sign in" />
            <Brand />
            <h1>Welcome back</h1>
            <p>Sign in to your admin workspace</p>
            {(error || status) && (
                <Alert tone={error ? 'red' : 'green'} icon={error ? 'alert' : 'check'} style={{ marginBottom: 18 }}>
                    {error ?? status}
                </Alert>
            )}
            <form className="rm-form" onSubmit={submit} noValidate>
                <Field id="email" label="Email" error={form.errors.email}>
                    <InputGroup icon="mail">
                        <input
                            className={`rm-input${form.errors.email ? ' is-invalid' : ''}`}
                            id="email"
                            type="email"
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                            placeholder="you@company.com"
                            autoComplete="email"
                            autoFocus
                        />
                    </InputGroup>
                </Field>
                <Field id="password" label="Password" error={form.errors.password}>
                    <InputGroup icon="lock">
                        <input
                            className={`rm-input${form.errors.password ? ' is-invalid' : ''}`}
                            id="password"
                            type="password"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                            placeholder="••••••••"
                            autoComplete="current-password"
                        />
                    </InputGroup>
                </Field>
                <label className="rm-check">
                    <input type="checkbox" checked={form.data.remember} onChange={(e) => form.setData('remember', e.target.checked)} /> Keep me signed in
                </label>
                <button className="rm-btn rm-btn--primary rm-btn--lg rm-btn--block" type="submit" disabled={form.processing}>
                    Sign in
                </button>
            </form>
        </main>
    );
}
