import { Moon, Sun } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useAppearance } from '@/hooks/use-appearance';
import { useT, type TranslationKey } from '@/i18n';

export function AdminThemeToggle() {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const { t } = useT();
    const isDark = resolvedAppearance === 'dark';
    const options = [
        {
            value: 'light',
            label: 'common.theme.toLight',
            icon: Sun,
        },
        {
            value: 'dark',
            label: 'common.theme.toDark',
            icon: Moon,
        },
    ] as const;

    return (
        <ToggleGroup
            type="single"
            value={resolvedAppearance}
            onValueChange={(value) => {
                if (value === 'light' || value === 'dark') {
                    updateAppearance(value);
                }
            }}
            variant="outline"
            size="sm"
            aria-label={t(
                isDark ? 'common.theme.toLight' : 'common.theme.toDark',
            )}
            data-admin-theme-toggle
            className="shrink-0"
        >
            {options.map(({ value, label, icon: Icon }) => {
                const translatedLabel = t(label as TranslationKey);

                return (
                    <ToggleGroupItem
                        key={value}
                        value={value}
                        aria-label={translatedLabel}
                        className="admin-theme-toggle-item min-w-9 px-2"
                    >
                        <Icon aria-hidden="true" className="size-4" />
                    </ToggleGroupItem>
                );
            })}
        </ToggleGroup>
    );
}
