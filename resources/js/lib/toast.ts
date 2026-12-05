/** Toast notifications: call `toast()` anywhere; `<Toaster />` renders them. */
import { useSyncExternalStore } from 'react';

import type { ToastTone } from '@/types';

export interface Toast {
    id: number;
    message: string;
    tone: ToastTone;
    leaving: boolean;
}

const DURATION = 3200;
let toasts: Toast[] = [];
let nextId = 0;
const listeners = new Set<() => void>();

function set(next: Toast[]) {
    toasts = next;
    listeners.forEach((listener) => listener());
}

export function toast(message: string, tone: ToastTone = 'green') {
    const id = ++nextId;
    set([...toasts, { id, message, tone, leaving: false }]);
    setTimeout(() => set(toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t))), DURATION);
}

/** Called when a toast's leave animation ends. */
export function removeToast(id: number) {
    set(toasts.filter((t) => t.id !== id));
}

export function useToasts() {
    return useSyncExternalStore(
        (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        () => toasts,
    );
}
