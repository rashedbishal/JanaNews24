import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { useT } from '@/i18n';

/**
 * Switches the CMS between the light and dark themes, like the toggle on the
 * public site. The button names the theme it will switch to.
 */
export function AdminThemeToggle() {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const { t } = useT();
    const isDark = resolvedAppearance === 'dark';
    const label = isDark ? t('common.theme.toLight') : t('common.theme.toDark');

    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
            aria-label={label}
            title={label}
            className="shrink-0 px-2 sm:px-3"
        >
            {isDark ? (
                <Sun aria-hidden="true" className="size-4" />
            ) : (
                <Moon aria-hidden="true" className="size-4" />
            )}
            <span className="hidden sm:inline">{label}</span>
        </Button>
    );
}
