/**
 * Liquid glass. Panels get a specular rim and a pointer sheen (CSS, with --mx/--my set here);
 * in Chromium they also refract the page at their edges through an SVG displacement filter
 * generated for each panel's size and corner radius.
 *
 * Panels are found by class, so anything React renders with a glass class is picked up by a
 * MutationObserver: no component needs to opt in.
 */
import { getGlass, subscribe } from './prefs';

const PANELS = '.rm-card, .rm-glass, .rm-modal__dialog, .rm-dropdown__menu, .rm-toast, .rm-auth__card';
const SHEEN = `${PANELS}, .rm-btn, .rm-icon-btn`;
const NS = 'http://www.w3.org/2000/svg';

// Backdrop refraction needs SVG filters in backdrop-filter, which only Chromium supports.
const canRefract =
    /Chrome\/\d+/.test(navigator.userAgent) &&
    !/Firefox\//.test(navigator.userAgent) &&
    !window.matchMedia('(prefers-reduced-transparency: reduce)').matches;

type Panel = HTMLElement & { _lgKey?: string | null; _lgFilter?: SVGFilterElement | null };

let defs: SVGDefsElement | null = null;
let filterId = 0;

function svg<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>, parent?: Element) {
    const node = document.createElementNS(NS, name);
    for (const key in attrs) node.setAttribute(key, String(attrs[key]));
    parent?.appendChild(node);
    return node;
}

function filterHost() {
    if (defs) return defs;
    // Not display:none: filters inside a hidden <svg> stop resolving.
    const host = svg('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute;width:0;height:0;overflow:hidden' });
    defs = svg('defs', {}, host);
    document.body.appendChild(host);
    return defs;
}

/** Displacement map for a rounded rectangle: neutral inside, pushing samples inward within the bezel. */
function lensMap(w: number, h: number, r: number, bezel: number) {
    const s = Math.max(1, Math.ceil(Math.max(w, h) / 360));
    const cw = Math.ceil(w / s);
    const ch = Math.ceil(h / s);
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(cw, ch);
    const d = img.data;
    const hw = w / 2;
    const hh = h / 2;
    for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
            const px = (x + 0.5) * s - hw;
            const py = (y + 0.5) * s - hh;
            const qx = Math.abs(px) - (hw - r);
            const qy = Math.abs(py) - (hh - r);
            let nx: number, ny: number, dist: number;
            if (qx > 0 && qy > 0) {
                const l = Math.hypot(qx, qy) || 1;
                dist = r - l;
                nx = qx / l;
                ny = qy / l;
            } else if (qx > qy) {
                dist = r - qx;
                nx = 1;
                ny = 0;
            } else {
                dist = r - qy;
                nx = 0;
                ny = 1;
            }
            nx *= px < 0 ? -1 : 1;
            ny *= py < 0 ? -1 : 1;
            const t = dist < bezel ? 1 - Math.max(0, dist) / bezel : 0;
            const m = t * t;
            const i = (y * cw + x) * 4;
            d[i] = 128 - nx * m * 127; // R: x displacement (inward)
            d[i + 1] = 128 - ny * m * 127; // G: y displacement (inward)
            d[i + 2] = 128;
            d[i + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL();
}

function refract(node: Panel) {
    if (!node.isConnected) return;
    if (!canRefract || getGlass() !== 'liquid') {
        node.style.removeProperty('backdrop-filter');
        node.style.removeProperty('-webkit-backdrop-filter');
        node._lgKey = null;
        return;
    }
    const w = node.offsetWidth;
    const h = node.offsetHeight;
    if (w < 24 || h < 24) return;
    const cs = getComputedStyle(node);
    const r = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, h / 2);
    const key = `${w}x${h}r${r}`;
    if (node._lgKey === key) return;
    node._lgKey = key;
    const bezel = Math.max(12, Math.min(30, r * 1.1));
    const scale = parseFloat(cs.getPropertyValue('--rm-lg-refraction')) || 44;
    if (!node._lgFilter) {
        const filter = svg('filter', {
            id: `rm-lg-${++filterId}`,
            x: 0,
            y: 0,
            filterUnits: 'userSpaceOnUse',
            primitiveUnits: 'userSpaceOnUse',
            'color-interpolation-filters': 'sRGB',
        }, filterHost());
        svg('feImage', { x: 0, y: 0, preserveAspectRatio: 'none', result: 'map' }, filter);
        svg('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G' }, filter);
        node._lgFilter = filter;
    }
    const filter = node._lgFilter;
    const image = filter.firstElementChild!;
    const displacement = filter.lastElementChild!;
    filter.setAttribute('width', String(w));
    filter.setAttribute('height', String(h));
    image.setAttribute('width', String(w));
    image.setAttribute('height', String(h));
    image.setAttribute('href', lensMap(w, h, r, bezel));
    displacement.setAttribute('scale', String(scale));
    const base = cs.getPropertyValue('--rm-lg-filter').trim() || 'blur(14px)';
    const value = `url(#${filter.id}) ${base}`;
    node.style.setProperty('backdrop-filter', value);
    node.style.setProperty('-webkit-backdrop-filter', value);
}

const pending = new Set<Panel>();
let frame = 0;
function schedule(node: Panel) {
    pending.add(node);
    if (!frame) {
        frame = requestAnimationFrame(() => {
            frame = 0;
            pending.forEach(refract);
            pending.clear();
        });
    }
}

const resizes = new ResizeObserver((entries) => entries.forEach((entry) => schedule(entry.target as Panel)));
const tracked = new Set<Panel>();

function glassify(node: Panel) {
    if (tracked.has(node)) return;
    tracked.add(node);
    resizes.observe(node);
    schedule(node);
}

function unglass(node: Panel) {
    if (!tracked.delete(node)) return;
    resizes.unobserve(node);
    node._lgFilter?.remove();
    node._lgFilter = null;
    node._lgKey = null;
}

function each(root: Node, fn: (panel: Panel) => void) {
    if (!(root instanceof HTMLElement)) return;
    if (root.matches(PANELS)) fn(root);
    root.querySelectorAll<Panel>(PANELS).forEach(fn);
}

/** Force a panel to rebuild its filter, e.g. after changing its radius. */
export function refreshGlass(node: HTMLElement) {
    (node as Panel)._lgKey = null;
    schedule(node as Panel);
}

export function startGlass() {
    each(document.body, glassify);
    new MutationObserver((mutations) => {
        for (const mutation of mutations) {
            mutation.removedNodes.forEach((node) => each(node, (panel) => !panel.isConnected && unglass(panel)));
            mutation.addedNodes.forEach((node) => each(node, glassify));
        }
    }).observe(document.body, { childList: true, subtree: true });

    // Theme and glass mode change the filter's base and whether refraction applies at all.
    subscribe(() => tracked.forEach(refreshGlass));

    // Pointer sheen: the highlight follows the cursor across glass.
    let sheenFrame = 0;
    let last: PointerEvent | null = null;
    document.addEventListener(
        'pointermove',
        (event) => {
            last = event;
            if (sheenFrame) return;
            sheenFrame = requestAnimationFrame(() => {
                sheenFrame = 0;
                const target = last?.target as Element | null;
                const glass = target?.closest?.(SHEEN) as HTMLElement | null;
                if (!glass || !last) return;
                const rect = glass.getBoundingClientRect();
                glass.style.setProperty('--mx', `${((last.clientX - rect.left) / rect.width) * 100}%`);
                glass.style.setProperty('--my', `${((last.clientY - rect.top) / rect.height) * 100}%`);
            });
        },
        { passive: true },
    );
}
