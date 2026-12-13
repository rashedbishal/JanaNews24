import AuthLayoutTemplate from '@/layouts/auth/auth-simple-layout';
import { useT, type TranslationKey } from '@/i18n';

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

    return (
        <AuthLayoutTemplate
            title={title ? t(title) : ''}
            description={description ? t(description) : ''}
        >
            {children}
        </AuthLayoutTemplate>
    );
}
