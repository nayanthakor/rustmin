/**
 * Theme, glass mode and sidebar state. They live as attributes on <html> (so CSS and the
 * pre-paint script in `app.html` can use them) and are persisted in localStorage.
 */
import { useSyncExternalStore } from 'react';

export type Theme = 'dark' | 'light';
export type Glass = 'liquid' | 'frost' | 'off';

const root = document.documentElement;
const listeners = new Set<() => void>();

const store = {
    set(key: string, value: string) {
        try {
            localStorage.setItem(key, value);
        } catch {
            /* private mode */
        }
    },
};

function emit() {
    listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export const getTheme = (): Theme => (root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
export const getGlass = (): Glass => (root.getAttribute('data-rm-glass') as Glass | null) ?? 'liquid';
export const isSidebarCollapsed = () => root.getAttribute('data-sidebar') === 'collapsed';

export function setTheme(theme: Theme) {
    root.setAttribute('data-theme', theme);
    store.set('rm-theme', theme);
    emit();
}

export function toggleTheme() {
    setTheme(getTheme() === 'light' ? 'dark' : 'light');
}

export function setGlass(mode: Glass) {
    if (mode === 'liquid') root.removeAttribute('data-rm-glass');
    else root.setAttribute('data-rm-glass', mode);
    store.set('rm-glass', mode);
    emit();
}

export function toggleSidebar() {
    const collapsed = !isSidebarCollapsed();
    if (collapsed) root.setAttribute('data-sidebar', 'collapsed');
    else root.removeAttribute('data-sidebar');
    store.set('rm-sidebar', collapsed ? 'collapsed' : 'expanded');
    emit();
}

export const useTheme = () => useSyncExternalStore(subscribe, getTheme);
export const useGlass = () => useSyncExternalStore(subscribe, getGlass);
export const useSidebarCollapsed = () => useSyncExternalStore(subscribe, isSidebarCollapsed);
