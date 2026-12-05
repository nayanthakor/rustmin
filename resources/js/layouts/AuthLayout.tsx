import type { ReactNode } from 'react';

import { Toaster } from '@/components/Toaster';

/** Centered shell for sign-in and error pages. */
export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <>
            <div className="rm-app rm-auth">{children}</div>
            <Toaster />
        </>
    );
}
