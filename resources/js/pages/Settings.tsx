import { Head } from '@inertiajs/react';
import { useState } from 'react';

import { Tabs } from '@/components/Tabs';
import { Alert, Field, PageHead } from '@/components/ui';
import { type Glass, setGlass, setTheme, type Theme, useGlass, useTheme } from '@/lib/prefs';
import { toast } from '@/lib/toast';

const NOTIFICATIONS = [
    ['Weekly summary', 'A digest of activity every Monday.', true],
    ['New sign-ups', 'When someone joins the workspace.', true],
    ['Failed payments', 'When a charge is declined.', true],
    ['Product updates', 'News about Rustmin releases.', false],
] as const;

export default function Settings() {
    const [tab, setTab] = useState('general');
    const theme = useTheme();
    const glass = useGlass();

    return (
        <>
            <Head title="Settings" />
            <PageHead title="Settings" lead="Workspace preferences, notifications and security." crumbs={[{ label: 'Settings' }]}>
                <Tabs
                    items={[
                        { key: 'general', label: 'General' },
                        { key: 'notify', label: 'Notifications' },
                        { key: 'security', label: 'Security' },
                    ]}
                    active={tab}
                    onChange={setTab}
                />
            </PageHead>

            {tab === 'general' && (
                <div className="rm-card rm-tab-panel" style={{ maxWidth: 860 }}>
                    <div className="rm-form">
                        <div className="rm-grid rm-grid--2">
                            <Field id="ws" label="Workspace name">
                                <input className="rm-input" id="ws" defaultValue="Rustmin" />
                            </Field>
                            <Field id="url" label="Workspace URL">
                                <input className="rm-input" id="url" defaultValue="admin.example.com" />
                            </Field>
                        </div>
                        <div className="rm-grid rm-grid--2">
                            <Field id="tz" label="Time zone">
                                <select className="rm-select" id="tz" defaultValue="Asia/Kolkata">
                                    <option>UTC</option>
                                    <option>Asia/Kolkata</option>
                                    <option>Europe/Berlin</option>
                                    <option>America/New_York</option>
                                </select>
                            </Field>
                            <Field id="cur" label="Currency">
                                <select className="rm-select" id="cur">
                                    <option>USD</option>
                                    <option>EUR</option>
                                    <option>INR</option>
                                </select>
                            </Field>
                        </div>
                        <div className="rm-grid rm-grid--2">
                            <Field label="Theme">
                                <div className="rm-row" style={{ gap: 22 }}>
                                    {(['dark', 'light'] as Theme[]).map((t) => (
                                        <label key={t} className="rm-check">
                                            <input type="radio" name="theme" checked={theme === t} onChange={() => setTheme(t)} /> {t === 'dark' ? 'Dark' : 'Light'}
                                        </label>
                                    ))}
                                </div>
                            </Field>
                            <Field label="Glass effect" help="Liquid bends the page at panel edges (Chrome and Edge). Off uses solid surfaces.">
                                <div className="rm-row rm-wrap" style={{ gap: 22 }}>
                                    {(
                                        [
                                            ['liquid', 'Liquid'],
                                            ['frost', 'Frosted'],
                                            ['off', 'Off'],
                                        ] as [Glass, string][]
                                    ).map(([mode, label]) => (
                                        <label key={mode} className="rm-check">
                                            <input type="radio" name="glass" checked={glass === mode} onChange={() => setGlass(mode)} /> {label}
                                        </label>
                                    ))}
                                </div>
                            </Field>
                        </div>
                        <div className="rm-form-actions">
                            <button className="rm-btn rm-btn--primary" type="button" onClick={() => toast('Settings saved')}>
                                Save changes
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {tab === 'notify' && (
                <div className="rm-card rm-tab-panel" style={{ maxWidth: 860 }}>
                    {NOTIFICATIONS.map(([title, text, on]) => (
                        <div key={title} className="rm-settings-row">
                            <div>
                                <strong>{title}</strong>
                                <p>{text}</p>
                            </div>
                            <label className="rm-switch">
                                <input type="checkbox" defaultChecked={on} aria-label={title} />
                            </label>
                        </div>
                    ))}
                </div>
            )}

            {tab === 'security' && (
                <div className="rm-card rm-tab-panel" style={{ maxWidth: 860 }}>
                    <Alert tone="orange" title="2 admins have two-factor auth turned off" style={{ marginBottom: 8 }}>
                        Ask them to turn it on, or enforce it for everyone below.
                    </Alert>
                    <div className="rm-settings-row">
                        <div>
                            <strong>Enforce two-factor auth</strong>
                            <p>Every member must set it up at next sign-in.</p>
                        </div>
                        <label className="rm-switch">
                            <input type="checkbox" aria-label="Enforce two-factor auth" />
                        </label>
                    </div>
                    <div className="rm-settings-row">
                        <div>
                            <strong>Session timeout</strong>
                            <p>Sign members out after inactivity.</p>
                        </div>
                        <select className="rm-select" style={{ width: 160 }} aria-label="Session timeout" defaultValue="2 hours">
                            <option>30 minutes</option>
                            <option>2 hours</option>
                            <option>1 day</option>
                        </select>
                    </div>
                    <div className="rm-settings-row">
                        <div>
                            <strong>Delete workspace</strong>
                            <p>Remove all data permanently.</p>
                        </div>
                        <button className="rm-btn rm-btn--danger rm-btn--sm" type="button">
                            Delete
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
