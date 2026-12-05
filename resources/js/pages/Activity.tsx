import { Head } from '@inertiajs/react';

import { Icon } from '@/components/Icon';
import { Badge, PageHead } from '@/components/ui';
import { toast } from '@/lib/toast';
import type { Tone } from '@/types';

interface Props {
    events: { who: string; initials: string; action: string; target: string; ip: string; when: string; tone: Tone }[];
}

export default function Activity({ events }: Props) {
    return (
        <>
            <Head title="Activity log" />
            <PageHead title="Activity log" lead="An audit trail of every change made in the workspace." crumbs={[{ label: 'Activity log' }]}>
                <button className="rm-btn" type="button" onClick={() => toast('CSV export started', 'info')}>
                    <Icon name="download" />
                    Export CSV
                </button>
            </PageHead>

            <article className="rm-card rm-card--flush">
                <div className="rm-toolbar">
                    <label className="rm-input-group rm-search" style={{ width: 'min(300px, 100%)' }}>
                        <Icon name="search" />
                        <input className="rm-input rm-input--sm" type="search" placeholder="Search events…" aria-label="Search events" style={{ height: 36 }} />
                    </label>
                    <select className="rm-select rm-select--sm" style={{ width: 160 }} aria-label="Member">
                        <option>All members</option>
                        <option>Ava Moreno</option>
                        <option>Marcus Hale</option>
                        <option>System</option>
                    </select>
                    <select className="rm-select rm-select--sm" style={{ width: 160 }} aria-label="Action">
                        <option>All actions</option>
                        <option>Created</option>
                        <option>Updated</option>
                        <option>Deleted</option>
                        <option>Signed in</option>
                    </select>
                    <div className="rm-grow" />
                    <span className="rm-row rm-muted" style={{ fontSize: 13, gap: 8 }}>
                        <Icon name="calendar" size="sm" />
                        Dec 01 – Dec 05, 2026
                    </span>
                </div>
                <div className="rm-table-wrap">
                    <table className="rm-table">
                        <thead>
                            <tr>
                                <th>Member</th>
                                <th>Action</th>
                                <th>Target</th>
                                <th className="rm-hide-sm">IP address</th>
                                <th>When</th>
                            </tr>
                        </thead>
                        <tbody>
                            {events.map((e) => (
                                <tr key={e.when + e.who}>
                                    <td>
                                        <div className="rm-cell-user">
                                            <span className={`rm-avatar rm-avatar--sm rm-tone-${e.tone}`}>{e.initials}</span>
                                            {e.who}
                                        </div>
                                    </td>
                                    <td>
                                        <Badge tone={e.tone}>{e.action}</Badge>
                                    </td>
                                    <td>{e.target}</td>
                                    <td className="rm-mono rm-muted rm-hide-sm">{e.ip}</td>
                                    <td className="rm-muted" style={{ whiteSpace: 'nowrap' }}>
                                        {e.when}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="rm-table-foot">
                    <span>Showing {events.length} events</span>
                    <nav className="rm-pagination" aria-label="Pagination">
                        <a href="#" aria-label="Previous">
                            ‹
                        </a>
                        <a href="#" className="is-active">
                            1
                        </a>
                        <a href="#">2</a>
                        <a href="#" aria-label="Next">
                            ›
                        </a>
                    </nav>
                </div>
            </article>
        </>
    );
}
