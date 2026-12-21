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

    function expandSelection(
        values: AdminPermissionName[],
    ): AdminPermissionName[] {
        const result = new Set(values);
        let changed = true;

        while (changed) {
            changed = false;
            for (const permission of permissions) {
                if (result.has(permission.value)) {
                    for (const required of permission.requires) {
                        if (!result.has(required)) {
                            result.add(required);
                            changed = true;
                        }
                    }
                }
            }
        }

        return [...result];
    }

    function dependentsOf(
        permission: AdminPermissionName,
    ): AdminPermissionName[] {
        return permissions
            .filter((option) => option.requires.includes(permission))
            .map((option) => option.value)
            .filter((value) => selected.includes(value));
    }

    function toggle(permission: AdminPermissionName, checked: boolean): void {
        if (checked) {
            onChange(expandSelection([...selected, permission]));
            return;
        }

        const dependents = dependentsOf(permission);
        if (dependents.length > 0) {
            return;
        }

        onChange(selected.filter((item) => item !== permission));
    }

    return (
        <div className="space-y-5">
            <div className="flex gap-2">
                <button
                    type="button"
                    className="rounded border px-3 py-1.5 text-sm"
                    onClick={() =>
                        onChange(
                            expandSelection(
                                permissions.map(
                                    (permission) => permission.value,
                                ),
                            ),
                        )
                    }
                >
                    {t('adminUsers.selectAllPermissions')}
                </button>
                <button
                    type="button"
                    className="rounded border px-3 py-1.5 text-sm"
                    onClick={() => onChange([])}
                >
                    {t('adminUsers.clearAllPermissions')}
                </button>
            </div>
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
                                    disabled={
                                        dependentsOf(permission.value).length >
                                        0
                                    }
                                    onCheckedChange={(checked) =>
                                        toggle(
                                            permission.value,
                                            checked === true,
                                        )
                                    }
                                />
                                <span className="text-sm">
                                    {t(permission.translation_key)}
                                    {permission.requires.length > 0 && (
                                        <span className="block text-xs text-muted-foreground">
                                            {t(
                                                'adminUsers.requiresPermissions',
                                            )}
                                            {permission.requires
                                                .map(
                                                    (required) =>
                                                        permissions.find(
                                                            (option) =>
                                                                option.value ===
                                                                required,
                                                        )?.translation_key,
                                                )
                                                .filter(
                                                    (
                                                        key,
                                                    ): key is AdminPermissionOption['translation_key'] =>
                                                        key !== undefined,
                                                )
                                                .map((key) => t(key))
                                                .join(', ')}
                                        </span>
                                    )}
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
