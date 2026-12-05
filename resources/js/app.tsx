import '../css/rustmin.css';
import './types';

import { createInertiaApp, router } from '@inertiajs/react';

import AdminLayout from './layouts/AdminLayout';
import AuthLayout from './layouts/AuthLayout';
import { startGlass } from './lib/glass';
import { toast } from './lib/toast';
import type { ToastTone } from './types';

const pages = import.meta.glob('./pages/**/*.tsx');

createInertiaApp({
    title: (title) => (title ? `${title} · Rustmin` : 'Rustmin'),
    resolve: async (name) => {
        const page = pages[`./pages/${name}.tsx`];
        if (!page) throw new Error(`Page not found: ${name}`);
        return ((await page()) as { default: never }).default;
    },
    // Sign-in and error pages use the centered shell; everything else the admin shell.
    layout: (name) => (name.startsWith('Auth/') || name === 'Error' ? AuthLayout : AdminLayout),
    progress: { color: 'var(--rm-pink)', showSpinner: false },
});

startGlass();

// Handlers call `toast()` / `toast_error()` (src/http/handlers/mod.rs); the message arrives as flash data.
const showFlash = (flash: { toast?: { message: string; tone: ToastTone } } | undefined) => {
    if (flash?.toast) toast(flash.toast.message, flash.toast.tone);
};
router.on('flash', (event) => showFlash(event.detail.flash));
