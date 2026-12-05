import { usePage } from '@inertiajs/react';

import type { AuthUser } from '@/types';

/**
 * The signed-in user and a permission check. Admin pages always have a user (their routes
 * require one), so `user` is typed as present there.
 */
export function useAuth() {
    const { auth } = usePage().props;
    return {
        user: auth?.user as AuthUser,
        can: (permission: string) => Boolean(auth?.can[permission]),
    };
}
