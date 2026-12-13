import type { Auth } from '@/types/auth';
import type { DayPeriod } from '@/types/bangla';
import type { Flash } from '@/types/ui';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            app: { name: string };
            site: { settings: { display: { day_periods: DayPeriod[] } } };
            auth: Auth;
            flash: Flash;
            sidebarOpen: boolean;
            adminLocale?: 'bn' | 'en';
            [key: string]: unknown;
        };
    }
}
