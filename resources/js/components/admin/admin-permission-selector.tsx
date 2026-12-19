import { Checkbox } from '@/components/ui/checkbox';
import { useT, type TranslationKey } from '@/i18n';
import type {
    AdminPermissionName,
    AdminPermissionOption,
    AdminPermissionModule,
} from '@/types';

type Props = {
    permissions: AdminPermissionOption[];
    selected: AdminPermissionName[];
    onChange: (permissions: AdminPermissionName[]) => void;
};

export function AdminPermissionSelector({
    permissions,
    selected,
    onChange,
}: Props) {
    const { t } = useT();
    const groups = new Map<AdminPermissionModule, AdminPermissionOption[]>();

    for (const permission of permissions) {
        const group = groups.get(permission.module) ?? [];
        group.push(permission);
        groups.set(permission.module, group);
    }

    function toggle(permission: AdminPermissionName, checked: boolean): void {
        onChange(
            checked
                ? [...selected, permission]
                : selected.filter((item) => item !== permission),
        );
    }

    return (
        <div className="space-y-5">
            {[...groups.entries()].map(([module, entries]) => (
                <fieldset
                    key={module}
                    className="space-y-3 rounded-lg border p-4"
                >
                    <legend className="px-1 font-medium">
                        {t(`permissionModules.${module}` as TranslationKey)}
                    </legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {entries.map((permission) => (
                            <label
                                key={permission.value}
                                htmlFor={`permission-${permission.value}`}
                                className="flex items-start gap-3 rounded-md p-2 hover:bg-muted/50"
                            >
                                <Checkbox
                                    id={`permission-${permission.value}`}
                                    checked={selected.includes(
                                        permission.value,
                                    )}
                                    onCheckedChange={(checked) =>
                                        toggle(
                                            permission.value,
                                            checked === true,
                                        )
                                    }
                                />
                                <span className="text-sm">
                                    {t(permission.translation_key)}
                                    {permission.sensitive && (
                                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-100">
                                            {t('adminUsers.sensitive')}
                                        </span>
                                    )}
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
            ))}
        </div>
    );
}
