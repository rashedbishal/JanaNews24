import { Link } from '@inertiajs/react';
import { KeyRound, Sun, UserRound } from 'lucide-react';
import { useT } from '@/i18n';
import { edit as profileSettings } from '@/routes/admin/settings/profile';
import { edit as passwordSettings } from '@/routes/admin/settings/password';
import { edit as appearanceSettings } from '@/routes/admin/settings/appearance';

type Props = {
    active: 'profile' | 'password' | 'appearance';
};

export function PersonalSettingsNav({ active }: Props) {
    const { t } = useT();
    const items = [
        {
            key: 'profile',
            label: t('settings.personal.profile'),
            icon: UserRound,
            href: profileSettings(),
        },
        {
            key: 'password',
            label: t('settings.personal.password'),
            icon: KeyRound,
            href: passwordSettings(),
        },
        {
            key: 'appearance',
            label: t('settings.personal.appearance'),
            icon: Sun,
            href: appearanceSettings(),
        },
    ] as const;

    return (
        <nav
            data-admin-personal-settings-nav
            aria-label={t('settings.personal.navigation')}
        >
            {items.map(({ key, label, icon: Icon, href }) => (
                <Link
                    key={key}
                    href={href}
                    aria-current={active === key ? 'page' : undefined}
                    data-active={active === key}
                >
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                </Link>
            ))}
        </nav>
    );
}
