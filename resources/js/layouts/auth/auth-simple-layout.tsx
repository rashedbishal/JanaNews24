import AppLogoIcon from '@/components/app-logo-icon';
import {
    LoginShell,
    bundledLoginBackground,
} from '@/components/admin/auth/login-shell';
import { AdminLocaleToggle } from '@/components/admin/admin-locale-toggle';
import { useLayoutVariant } from '@/hooks/use-layout-variant';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
    background = bundledLoginBackground,
}: AuthLayoutProps) {
    const variant = useLayoutVariant();

    return (
        <LoginShell
            variant={variant}
            background={background}
            headerAction={<AdminLocaleToggle />}
        >
            <div className="space-y-3">
                <AppLogoIcon className="mb-4 size-10" aria-hidden="true" />
                <h1 className="text-2xl leading-relaxed font-semibold tracking-tight">
                    {title}
                </h1>
                <p className="text-sm leading-relaxed text-muted-foreground">
                    {description}
                </p>
            </div>
            {children}
        </LoginShell>
    );
}
