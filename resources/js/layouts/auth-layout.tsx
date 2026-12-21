import AuthLayoutTemplate from '@/layouts/auth/auth-simple-layout';
import { useT, type TranslationKey } from '@/i18n';
import { usePage } from '@inertiajs/react';
import type { LoginBackground } from '@/types/auth';
import type { PageProps } from '@/types/ui';

export default function AuthLayout({
    title,
    description,
    children,
}: {
    title?: TranslationKey;
    description?: TranslationKey;
    children: React.ReactNode;
}) {
    const { t } = useT();
    const { loginBackground } =
        usePage<PageProps<{ loginBackground?: LoginBackground }>>().props;

    return (
        <AuthLayoutTemplate
            title={title ? t(title) : ''}
            description={description ? t(description) : ''}
            background={loginBackground}
        >
            {children}
        </AuthLayoutTemplate>
    );
}
