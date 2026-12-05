/** Dependency-free SVG charts: line/area with ranges, sparklines and donuts. Colours are CSS values. */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import type { Tone } from '@/types';

export interface Series {
    name: string;
    values: number[];
    color?: string;
    dashed?: boolean;
}

export interface ChartData {
    labels: string[];
    series: Series[];
}

export interface ChartConfig {
    label?: string;
    prefix?: string;
    suffix?: string;
    /** Several datasets to switch between (see `range`), or a single one at the top level. */
    ranges?: Record<string, ChartData>;
    labels?: string[];
    series?: Series[];
}

function niceTicks(max: number, count: number) {
    if (max <= 0) return [0, 1];
    const raw = max / count;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
    const ticks: number[] = [];
    for (let v = 0; v <= max + step * 0.001; v += step) ticks.push(v);
    if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
    return ticks;
}

function short(v: number) {
    const a = Math.abs(v);
    if (a >= 1e6) return `${(v / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '')}M`;
    if (a >= 1e3) return `${(v / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, '')}k`;
    return String(Math.round(v * 100) / 100);
}

/** Cubic smoothing that never overshoots far between points. */
function smoothPath(pts: [number, number][]) {
    if (pts.length < 2) return '';
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] ?? pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] ?? p2;
        const t = 0.18;
        d += ` C${p1[0] + (p2[0] - p0[0]) * t},${p1[1] + (p2[1] - p0[1]) * t} ${p2[0] - (p3[0] - p1[0]) * t},${p2[1] - (p3[1] - p1[1]) * t} ${p2[0]},${p2[1]}`;
    }
    return d;
}

function useSize<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    useLayoutEffect(() => {
        const node = ref.current;
        if (!node) return;
        const measure = () => setSize({ width: node.clientWidth, height: node.clientHeight });
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        return () => observer.disconnect();
    }, []);
    return [ref, size] as const;
}

/** Line/area chart with a hover cursor and tooltip. Pass `range` to pick one of `config.ranges`. */
export function LineChart({ config, range, style }: { config: ChartConfig; range?: string; style?: React.CSSProperties }) {
    const [host, { width: W, height: H }] = useSize<HTMLDivElement>();
    const [hover, setHover] = useState<number | null>(null);
    const tip = useRef<HTMLDivElement>(null);
    const [tipLeft, setTipLeft] = useState(0);
    const uid = useId().replace(/:/g, '');

    const ranges = config.ranges ?? { default: { labels: config.labels ?? [], series: config.series ?? [] } };
    const data = ranges[range ?? ''] ?? Object.values(ranges)[0];
    const pad = { t: 10, r: 8, b: 28, l: 44 };
    const iw = W - pad.l - pad.r;
    const ih = H - pad.t - pad.b;
    const n = data.labels.length;
    const max = Math.max(0, ...data.series.flatMap((s) => s.values));
    const ticks = niceTicks(max, 4);
    const top = ticks[ticks.length - 1];
    const x = (i: number) => pad.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
    const y = (v: number) => pad.t + ih - (v / top) * ih;
    const fmt = (v: number) => `${config.prefix ?? ''}${short(v)}${config.suffix ?? ''}`;
    const full = (v: number) => `${config.prefix ?? ''}${Number(v).toLocaleString()}${config.suffix ?? ''}`;
    const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 64))));

    useLayoutEffect(() => {
        if (hover === null || !tip.current) return;
        const tw = tip.current.offsetWidth;
        let left = x(hover) + 14;
        if (left + tw > W) left = x(hover) - tw - 14;
        setTipLeft(left);
    }, [hover, W]);

    const onMove = (event: React.MouseEvent<SVGRectElement>) => {
        const rect = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
        const i = Math.round(((event.clientX - rect.left - pad.l) / iw) * (n - 1));
        setHover(Math.max(0, Math.min(n - 1, i)));
    };

    return (
        <div ref={host} className="rm-chart" style={style}>
            {W > 0 && H > 0 && (
                <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={config.label ?? 'Chart'}>
                    <defs>
                        {data.series.map((s, si) => (
                            <linearGradient key={si} id={`${uid}-area-${si}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" style={{ stopColor: s.color ?? 'var(--rm-pink)', stopOpacity: si === 0 ? 0.32 : 0.14 }} />
                                <stop offset="100%" style={{ stopColor: s.color ?? 'var(--rm-pink)', stopOpacity: 0 }} />
                            </linearGradient>
                        ))}
                    </defs>
                    {ticks.map((t) => (
                        <line key={t} className="rm-gridline" x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} />
                    ))}
                    <g className="rm-axis">
                        {ticks.map((t) => (
                            <text key={t} x={pad.l - 10} y={y(t) + 4} textAnchor="end">
                                {fmt(t)}
                            </text>
                        ))}
                        {data.labels.map((label, i) => {
                            if (i % every !== 0 && i !== n - 1) return null;
                            if (i === n - 1 && i % every !== 0 && (n - 1) % every < every / 2) return null;
                            return (
                                <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>
                                    {label}
                                </text>
                            );
                        })}
                    </g>
                    {data.series.map((s, si) => {
                        const d = smoothPath(s.values.map((v, i) => [x(i), y(v)]));
                        return (
                            <g key={si}>
                                {!s.dashed && <path d={`${d} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#${uid}-area-${si})`} />}
                                <path d={d} className={`rm-series${s.dashed ? ' rm-series--dashed' : ''}`} style={{ stroke: s.color ?? 'var(--rm-pink)' }} />
                            </g>
                        );
                    })}
                    <line className="rm-cursor" x1={x(hover ?? 0)} x2={x(hover ?? 0)} y1={pad.t} y2={pad.t + ih} opacity={hover === null ? 0 : 1} />
                    {data.series.map((s, si) => (
                        <circle
                            key={si}
                            r={5}
                            className="rm-hover-dot"
                            cx={x(hover ?? 0)}
                            cy={y(s.values[hover ?? 0] ?? 0)}
                            opacity={hover === null ? 0 : 1}
                            style={{ fill: s.color ?? 'var(--rm-pink)' }}
                        />
                    ))}
                    <rect x={pad.l} y={pad.t} width={Math.max(0, iw)} height={Math.max(0, ih)} fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
                </svg>
            )}
            <div ref={tip} className="rm-chart__tip rm-glass" style={{ opacity: hover === null ? 0 : 1, left: tipLeft, top: pad.t }}>
                {hover !== null && (
                    <>
                        <div className="rm-chart__tip-title">{data.labels[hover]}</div>
                        {data.series.map((s, si) => (
                            <div key={si} className="rm-chart__tip-row">
                                <span className="rm-swatch" style={{ '--_c': s.color ?? 'var(--rm-pink)' } as React.CSSProperties} />
                                {s.name}
                                <strong>{full(s.values[hover])}</strong>
                            </div>
                        ))}
                    </>
                )}
            </div>
        </div>
    );
}

/** A small trend line for stat cards. Its colour comes from `tone`. */
export function Sparkline({ values, tone }: { values: number[]; tone: Tone }) {
    const id = useId().replace(/:/g, '');
    const W = 104;
    const H = 40;
    const max = Math.max(...values);
    const min = Math.min(...values);
    const span = max - min || 1;
    const d = smoothPath(values.map((v, i) => [(i / (values.length - 1)) * W, 4 + (1 - (v - min) / span) * (H - 8)]));
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className={`rm-spark rm-tone-${tone}`} aria-hidden="true">
            <defs>
                <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="currentColor" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
                </linearGradient>
            </defs>
            <path d={`${d} L${W},${H} L0,${H} Z`} fill={`url(#${id})`} />
            <path d={d} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
        </svg>
    );
}

export interface DonutConfig {
    label?: string;
    center?: string;
    caption?: string;
    items: { label: string; value: number; color: string }[];
}

/** A donut with a centre figure; segments grow in on mount. */
export function Donut({ config, style }: { config: DonutConfig; style?: React.CSSProperties }) {
    const [drawn, setDrawn] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    useEffect(() => {
        if (drawn) return;
        const frame = requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(true)));
        return () => cancelAnimationFrame(frame);
    }, [drawn]);

    const total = config.items.reduce((sum, item) => sum + item.value, 0);
    const R = 42;
    const C = 2 * Math.PI * R;
    const gap = config.items.length > 1 ? 1.6 : 0;
    let offset = 0;

    return (
        <div className="rm-donut" style={style}>
            <svg viewBox="0 0 100 100" role="img" aria-label={config.label ?? 'Breakdown'}>
                <circle cx={50} cy={50} r={R} style={{ stroke: 'var(--rm-surface-2)' }} />
                {config.items.map((item) => {
                    const len = (item.value / total) * C;
                    const start = offset;
                    offset += len;
                    return (
                        <circle
                            key={item.label}
                            cx={50}
                            cy={50}
                            r={R}
                            strokeLinecap="round"
                            strokeDashoffset={-start}
                            strokeDasharray={drawn ? `${Math.max(0, len - gap)} ${C}` : `0 ${C}`}
                            style={{ stroke: item.color }}
                        />
                    );
                })}
            </svg>
            <div className="rm-donut__center">
                <strong>{config.center ?? total.toLocaleString()}</strong>
                <span>{config.caption ?? 'Total'}</span>
            </div>
        </div>
    );
}
