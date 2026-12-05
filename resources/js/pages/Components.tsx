import { Head } from '@inertiajs/react';
import { useState } from 'react';

import { Donut, LineChart, Sparkline } from '@/components/charts';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { Tabs } from '@/components/Tabs';
import { Alert, Badge, Field, IconTile, PageHead } from '@/components/ui';
import { toast } from '@/lib/toast';
import type { Tone } from '@/types';

const TONES: Tone[] = ['pink', 'violet', 'indigo', 'orange', 'green', 'red', 'yellow', 'mix', 'gray'];
const STATS: [string, string, Tone, string, number[]][] = [
    ['Revenue', '$84,320', 'pink', 'dollar', [32, 40, 36, 48, 44, 58, 54, 66]],
    ['Users', '2,481', 'violet', 'users', [20, 24, 22, 30, 28, 26, 34, 38]],
    ['Orders', '1,093', 'orange', 'cart', [48, 44, 46, 40, 42, 38, 40, 36]],
    ['Uptime', '99.98%', 'green', 'activity', [30, 32, 31, 34, 33, 36, 35, 37]],
];

const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);

/** A living style guide: every theme component, rendered with the React components in `components/`. */
export default function Components() {
    const [modal, setModal] = useState(false);
    const [tab, setTab] = useState('overview');

    return (
        <>
            <Head title="UI components" />
            <PageHead
                title="UI components"
                lead={
                    <>
                        Every building block in the Rustmin theme. The React components live in <code>resources/js/components</code>.
                    </>
                }
                crumbs={[{ label: 'UI components' }]}
            />

            <div className="rm-section-title" style={{ marginTop: 0 }}>
                Buttons
            </div>
            <div className="rm-card rm-row rm-wrap">
                <button className="rm-btn rm-btn--primary">
                    <Icon name="plus" />
                    Primary
                </button>
                <button className="rm-btn">Default</button>
                <button className="rm-btn rm-btn--light">Light</button>
                <button className="rm-btn rm-btn--ghost">Ghost</button>
                <button className="rm-btn rm-btn--danger">Danger</button>
                <button className="rm-btn rm-btn--primary rm-btn--sm">Small</button>
                <button className="rm-btn rm-btn--lg">Large</button>
                <button className="rm-btn" disabled>
                    Disabled
                </button>
                <button className="rm-icon-btn" aria-label="Notifications">
                    <Icon name="bell" />
                    <span className="rm-icon-btn__badge" />
                </button>
                <button className="rm-icon-btn rm-icon-btn--sm" aria-label="More">
                    <Icon name="more" size="sm" />
                </button>
            </div>

            <div className="rm-section-title">Stat cards</div>
            <div className="rm-grid rm-grid--4">
                {STATS.map(([label, value, tone, icon, spark], i) => (
                    <article key={label} className="rm-card rm-stat-card">
                        <div className="rm-stat-card__top">
                            <IconTile icon={icon} tone={tone} />
                            <span className="rm-stat-card__label">{label}</span>
                        </div>
                        <div className="rm-stat-card__body">
                            <div className="rm-stat-card__value">{value}</div>
                            <Sparkline values={spark} tone={tone} />
                        </div>
                        <div className="rm-stat-card__foot">
                            <span className={`rm-delta${i === 2 ? ' rm-delta--down' : ''}`}>{(i + 1) * 3}.2%</span> vs last month
                        </div>
                    </article>
                ))}
            </div>

            <div className="rm-section-title">Charts</div>
            <div className="rm-grid rm-grid--main">
                <article className="rm-card">
                    <div className="rm-card__head">
                        <div className="rm-card__title">Line / area chart</div>
                        <span className="rm-card__sub">Hover for the tooltip</span>
                    </div>
                    <LineChart
                        style={{ height: 240 }}
                        config={{
                            prefix: '$',
                            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
                            series: [
                                { name: 'Revenue', values: [12, 19, 15, 24, 22, 30, 28, 36], color: 'var(--rm-pink)' },
                                { name: 'Costs', values: [8, 10, 11, 13, 12, 15, 16, 18], color: 'var(--rm-indigo)' },
                            ],
                        }}
                    />
                </article>
                <article className="rm-card">
                    <div className="rm-card__head">
                        <div className="rm-card__title">Donut</div>
                    </div>
                    <Donut
                        style={{ width: 160 }}
                        config={{
                            center: '72%',
                            caption: 'Complete',
                            items: [
                                { label: 'Done', value: 72, color: 'var(--rm-green)' },
                                { label: 'Open', value: 28, color: 'var(--rm-orange)' },
                            ],
                        }}
                    />
                </article>
            </div>

            <div className="rm-section-title">Badges, avatars &amp; icon tiles</div>
            <div className="rm-card rm-stack" style={{ gap: 18 }}>
                <div className="rm-row rm-wrap">
                    {TONES.map((t) => (
                        <Badge key={t} tone={t} soft={false}>
                            {capitalize(t)}
                        </Badge>
                    ))}
                </div>
                <div className="rm-row rm-wrap">
                    {TONES.map((t) => (
                        <Badge key={t} tone={t} dot>
                            {capitalize(t)}
                        </Badge>
                    ))}
                </div>
                <div className="rm-row rm-wrap" style={{ gap: 18 }}>
                    <span className="rm-avatar rm-avatar--sm rm-tone-violet">SM</span>
                    <span className="rm-avatar rm-tone-orange">MD</span>
                    <span className="rm-avatar rm-avatar--lg rm-tone-green">LG</span>
                    <span className="rm-avatar rm-avatar--xl rm-tone-pink">XL</span>
                    <div className="rm-avatar-stack">
                        {(['pink', 'violet', 'indigo', 'green'] as Tone[]).map((t, i) => (
                            <span key={t} className={`rm-avatar rm-tone-${t}`}>
                                U{i + 1}
                            </span>
                        ))}
                    </div>
                    {(['pink', 'violet', 'green', 'orange'] as Tone[]).map((t) => (
                        <IconTile key={t} icon="package" tone={t} />
                    ))}
                </div>
            </div>

            <div className="rm-section-title">Forms</div>
            <div className="rm-card rm-grid rm-grid--3">
                <Field id="c-text" label="Text input" help="Helper text">
                    <input className="rm-input" id="c-text" placeholder="Placeholder" />
                </Field>
                <Field id="c-err" label="Invalid" error="Enter a valid email address.">
                    <input className="rm-input is-invalid" id="c-err" defaultValue="not-an-email" />
                </Field>
                <Field id="c-sel" label="Select">
                    <select className="rm-select" id="c-sel">
                        <option>Option one</option>
                        <option>Option two</option>
                    </select>
                </Field>
                <Field label="Checkboxes">
                    <div className="rm-row" style={{ gap: 18 }}>
                        <label className="rm-check">
                            <input type="checkbox" defaultChecked /> One
                        </label>
                        <label className="rm-check">
                            <input type="checkbox" /> Two
                        </label>
                    </div>
                </Field>
                <Field label="Radios">
                    <div className="rm-row" style={{ gap: 18 }}>
                        <label className="rm-check">
                            <input type="radio" name="r" defaultChecked /> Yes
                        </label>
                        <label className="rm-check">
                            <input type="radio" name="r" /> No
                        </label>
                    </div>
                </Field>
                <Field label="Switch">
                    <label className="rm-switch">
                        <input type="checkbox" defaultChecked /> Enabled
                    </label>
                </Field>
            </div>

            <div className="rm-section-title">Feedback &amp; overlays</div>
            <div className="rm-grid rm-grid--2">
                <div className="rm-stack">
                    <Alert title="Heads up" dismissible>
                        A new version of the theme is available.
                    </Alert>
                    <Alert tone="green" title="Saved">
                        Your changes are live.
                    </Alert>
                    <Alert tone="red" title="Payment failed">
                        The card on file was declined.
                    </Alert>
                </div>
                <div className="rm-card rm-stack" style={{ gap: 18 }}>
                    <div className="rm-row rm-wrap">
                        <button className="rm-btn" onClick={() => toast('Saved successfully')}>
                            Success toast
                        </button>
                        <button className="rm-btn" onClick={() => toast('Something went wrong', 'red')}>
                            Error toast
                        </button>
                        <button className="rm-btn rm-btn--primary" onClick={() => setModal(true)}>
                            Open modal
                        </button>
                    </div>
                    <Tabs
                        items={[
                            { key: 'overview', label: 'Overview' },
                            { key: 'details', label: 'Details' },
                        ]}
                        active={tab}
                        onChange={setTab}
                    />
                    <p className="rm-tab-panel rm-muted">
                        {tab === 'overview' ? (
                            <>
                                Tabs are controlled: <code>{'<Tabs active={tab} onChange={setTab} />'}</code>.
                            </>
                        ) : (
                            'Second panel content.'
                        )}
                    </p>
                </div>
            </div>

            <div className="rm-section-title">Feed &amp; empty state</div>
            <div className="rm-grid rm-grid--2">
                <div className="rm-card">
                    <ul className="rm-feed">
                        <li>
                            <IconTile icon="check-circle" tone="green" />
                            <div className="rm-feed__body">
                                <strong>Backup</strong> completed<time>6 h ago</time>
                            </div>
                        </li>
                        <li>
                            <IconTile icon="users" tone="violet" />
                            <div className="rm-feed__body">
                                <strong>Theo</strong> invited 12 users<time>Yesterday</time>
                            </div>
                        </li>
                    </ul>
                </div>
                <div className="rm-card rm-empty">
                    <IconTile icon="package" tone="gray" iconSize="lg" />
                    <strong style={{ color: 'var(--rm-text)' }}>No products yet</strong>
                    <span>Add your first product to start selling.</span>
                    <button className="rm-btn rm-btn--primary rm-btn--sm">Add product</button>
                </div>
            </div>

            <Modal
                open={modal}
                onClose={() => setModal(false)}
                title="Modal title"
                actions={
                    <>
                        <button className="rm-btn rm-btn--ghost" onClick={() => setModal(false)}>
                            Cancel
                        </button>
                        <button className="rm-btn rm-btn--primary" onClick={() => setModal(false)}>
                            Confirm
                        </button>
                    </>
                }
            >
                <p>Close with the buttons, the backdrop, or the Escape key.</p>
            </Modal>
        </>
    );
}
