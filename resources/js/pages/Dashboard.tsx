import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

import { type ChartConfig, Donut, type DonutConfig, LineChart, Sparkline } from '@/components/charts';
import { Icon } from '@/components/Icon';
import { Tabs } from '@/components/Tabs';
import { Badge, IconTile, PageHead, Progress } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { toast } from '@/lib/toast';
import type { Tone } from '@/types';

interface Props {
    stats: { label: string; value: string; delta: string; up: boolean; icon: string; tone: Tone; spark: number[] }[];
    revenue: ChartConfig & { range: string };
    traffic: Omit<DonutConfig, 'items'> & { items: { label: string; value: number; display: string; share: number; color: string }[] };
    orders: { id: string; customer: string; initials: string; date: string; amount: string; status: string; tone: Tone }[];
    activity: { who: string; what: string; when: string; icon: string; tone: Tone }[];
    products: { name: string; sales: string; pct: number; tone: Tone }[];
    health: { label: string; value: string; pct: number; tone: Tone }[];
}

const AVATAR_TONES: Tone[] = ['violet', 'orange', 'indigo', 'pink', 'mix', 'green'];

export default function Dashboard({ stats, revenue, traffic, orders, activity, products, health }: Props) {
    const { user, can } = useAuth();
    const [range, setRange] = useState(revenue.range);

    return (
        <>
            <Head title="Dashboard" />
            <PageHead title="Dashboard" lead={`Welcome back, ${user.first_name}. Here's what's happening across your workspace.`}>
                <div className="rm-row rm-wrap">
                    <select className="rm-select rm-select--sm" style={{ width: 170 }} aria-label="Date range" defaultValue="30">
                        <option value="7">Last 7 days</option>
                        <option value="30">Last 30 days</option>
                        <option value="365">Last 12 months</option>
                    </select>
                    <button className="rm-btn rm-btn--sm" type="button" onClick={() => toast('Report export started', 'info')}>
                        <Icon name="download" size="sm" />
                        Export
                    </button>
                    {can('users.create') && (
                        <Link className="rm-btn rm-btn--primary rm-btn--sm" href="/admin/users/create">
                            <Icon name="plus" size="sm" />
                            Add user
                        </Link>
                    )}
                </div>
            </PageHead>

            <section className="rm-grid rm-grid--4" aria-label="Key metrics">
                {stats.map((s) => (
                    <article key={s.label} className="rm-card rm-stat-card">
                        <div className="rm-stat-card__top">
                            <IconTile icon={s.icon} tone={s.tone} />
                            <span className="rm-stat-card__label">{s.label}</span>
                        </div>
                        <div className="rm-stat-card__body">
                            <div className="rm-stat-card__value">{s.value}</div>
                            <Sparkline values={s.spark} tone={s.tone} />
                        </div>
                        <div className="rm-stat-card__foot">
                            <span className={`rm-delta${s.up ? '' : ' rm-delta--down'}`}>{s.delta}</span> vs last month
                        </div>
                    </article>
                ))}
            </section>

            <section className="rm-grid rm-grid--main rm-section">
                <article className="rm-card rm-card--chart">
                    <div className="rm-card__head">
                        <div>
                            <div className="rm-card__title">Revenue overview</div>
                            <div className="rm-legend-inline" style={{ marginTop: 6 }}>
                                <span>
                                    <i className="rm-swatch rm-swatch--line rm-tone-pink" />
                                    This period
                                </span>
                                <span>
                                    <i className="rm-swatch rm-swatch--dashed rm-tone-violet" />
                                    Previous period
                                </span>
                            </div>
                        </div>
                        <Tabs
                            items={[
                                { key: '7d', label: '7D' },
                                { key: '30d', label: '30D' },
                                { key: '12m', label: '12M' },
                            ]}
                            active={range}
                            onChange={setRange}
                        />
                    </div>
                    <LineChart config={revenue} range={range} />
                </article>

                <article className="rm-card">
                    <div className="rm-card__head">
                        <div>
                            <div className="rm-card__title">Traffic sources</div>
                            <div className="rm-card__sub">Last 30 days</div>
                        </div>
                        <button className="rm-icon-btn rm-icon-btn--sm rm-icon-btn--plain" type="button" aria-label="More options">
                            <Icon name="more" />
                        </button>
                    </div>
                    <Donut config={traffic} />
                    <ul className="rm-legend">
                        {traffic.items.map((t) => (
                            <li key={t.label}>
                                <span className="rm-swatch" style={{ '--_c': t.color } as React.CSSProperties} />
                                <span>{t.label}</span>
                                <strong>{t.display}</strong>
                                <small>{t.share}%</small>
                            </li>
                        ))}
                    </ul>
                </article>
            </section>

            <section className="rm-grid rm-grid--main rm-section">
                <article className="rm-card rm-card--flush">
                    <div className="rm-card__head">
                        <div>
                            <div className="rm-card__title">Recent orders</div>
                            <div className="rm-card__sub">The latest transactions</div>
                        </div>
                        <a className="rm-btn rm-btn--sm" href="#">
                            View all <Icon name="chevron" size="sm" />
                        </a>
                    </div>
                    <div className="rm-table-wrap">
                        <table className="rm-table">
                            <thead>
                                <tr>
                                    <th>Order</th>
                                    <th>Customer</th>
                                    <th>Date</th>
                                    <th className="rm-text-right">Amount</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((o, i) => (
                                    <tr key={o.id}>
                                        <td className="rm-mono">{o.id}</td>
                                        <td>
                                            <div className="rm-cell-user">
                                                <span className={`rm-avatar rm-avatar--sm rm-tone-${AVATAR_TONES[i % 6]}`}>{o.initials}</span>
                                                {o.customer}
                                            </div>
                                        </td>
                                        <td className="rm-muted">{o.date}</td>
                                        <td className="rm-text-right rm-num">{o.amount}</td>
                                        <td>
                                            <Badge tone={o.tone} dot>
                                                {o.status}
                                            </Badge>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </article>

                <article className="rm-card">
                    <div className="rm-card__head">
                        <div>
                            <div className="rm-card__title">Recent activity</div>
                            <div className="rm-card__sub">Across all modules</div>
                        </div>
                        <Link className="rm-link" href="/admin/activity" style={{ fontSize: 13 }}>
                            View log
                        </Link>
                    </div>
                    <ul className="rm-feed">
                        {activity.map((a) => (
                            <li key={a.who + a.what}>
                                <IconTile icon={a.icon} tone={a.tone} />
                                <div className="rm-feed__body">
                                    <strong>{a.who}</strong> {a.what}
                                    <time>{a.when}</time>
                                </div>
                            </li>
                        ))}
                    </ul>
                </article>
            </section>

            <section className="rm-grid rm-grid--2 rm-section">
                <article className="rm-card">
                    <div className="rm-card__head">
                        <div>
                            <div className="rm-card__title">Top products</div>
                            <div className="rm-card__sub">By revenue this month</div>
                        </div>
                    </div>
                    <div className="rm-stack" style={{ gap: 18 }}>
                        {products.map((p) => (
                            <div key={p.name} className="rm-meter">
                                <div className="rm-meter__head">
                                    <span>{p.name}</span>
                                    <span>{p.sales}</span>
                                </div>
                                <Progress pct={p.pct} tone={p.tone} />
                            </div>
                        ))}
                    </div>
                </article>
                <article className="rm-card">
                    <div className="rm-card__head">
                        <div>
                            <div className="rm-card__title">System health</div>
                            <div className="rm-card__sub">Last 24 hours</div>
                        </div>
                        <Badge tone="green" dot>
                            All systems normal
                        </Badge>
                    </div>
                    <div className="rm-stack" style={{ gap: 18 }}>
                        {health.map((h) => (
                            <div key={h.label} className="rm-meter">
                                <div className="rm-meter__head">
                                    <span>{h.label}</span>
                                    <span>{h.value}</span>
                                </div>
                                <Progress pct={h.pct} tone={h.tone} />
                            </div>
                        ))}
                    </div>
                </article>
            </section>
        </>
    );
}
