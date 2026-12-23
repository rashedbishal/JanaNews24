import { Checkbox } from '@/components/ui/checkbox';
import { useT, type TranslationKey } from '@/i18n';
import type {
    AdminPermissionName,
    AdminPermissionOption,
    AdminPermissionModule,
} from '@/types';
import { FolderKey, LockKeyhole, ShieldAlert } from 'lucide-react';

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
        values: AdminPermissionName[] = selected,
    ): AdminPermissionOption[] {
        return permissions.filter(
            (option) =>
                option.requires.includes(permission) &&
                values.includes(option.value),
        );
    }

    function toggle(permission: AdminPermissionName, checked: boolean): void {
        if (checked) {
            onChange(expandSelection([...selected, permission]));
            return;
        }

        if (dependentsOf(permission).length > 0) {
            return;
        }

        onChange(selected.filter((item) => item !== permission));
    }

    function toggleGroup(
        entries: AdminPermissionOption[],
        checked: boolean,
    ): void {
        if (checked) {
            onChange(
                expandSelection([
                    ...selected,
                    ...entries.map((permission) => permission.value),
                ]),
            );
            return;
        }

        const groupValues = new Set(entries.map(({ value }) => value));
        let next = [...selected];
        let changed = true;

        while (changed) {
            changed = false;
            for (const value of groupValues) {
                if (
                    next.includes(value) &&
                    dependentsOf(value, next).length === 0
                ) {
                    next = next.filter((item) => item !== value);
                    changed = true;
                }
            }
        }

        onChange(next);
    }

    return (
        <div className="admin-permission-selector">
            <div data-admin-permission-summary>
                <strong>
                    {t('adminUsers.permissionsSelected', {
                        count: selected.length,
                    })}
                </strong>
                <div>
                    <button
                        type="button"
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
                    <button type="button" onClick={() => onChange([])}>
                        {t('adminUsers.clearAllPermissions')}
                    </button>
                </div>
            </div>
            {[...groups.entries()].map(([module, entries]) => {
                const selectedCount = entries.filter(({ value }) =>
                    selected.includes(value),
                ).length;
                const groupId = `permission-group-${module}`;

                return (
                    <fieldset
                        key={module}
                        data-admin-permission-group
                        className="space-y-3"
                    >
                        <legend>
                            <span data-admin-permission-module-icon>
                                <FolderKey aria-hidden="true" />
                            </span>
                            <span>
                                {t(
                                    `permissionModules.${module}` as TranslationKey,
                                )}
                            </span>
                            <span data-admin-permission-count>
                                {t('adminUsers.moduleSelected', {
                                    selected: selectedCount,
                                    total: entries.length,
                                })}
                            </span>
                        </legend>
                        <label
                            data-admin-permission-group-select
                            htmlFor={groupId}
                        >
                            <Checkbox
                                id={groupId}
                                checked={
                                    selectedCount === entries.length
                                        ? true
                                        : selectedCount > 0
                                          ? 'indeterminate'
                                          : false
                                }
                                onCheckedChange={(checked) =>
                                    toggleGroup(entries, checked === true)
                                }
                            />
                            <span>
                                {t('adminUsers.selectModulePermissions')}
                            </span>
                        </label>
                        <div data-admin-permission-rows>
                            {entries.map((permission) => {
                                const dependents = dependentsOf(
                                    permission.value,
                                );
                                const locked = dependents.length > 0;
                                const lockReasonId = `permission-lock-${permission.value}`;
                                const lockReason = locked
                                    ? t('adminUsers.requiredBy', {
                                          permissions: dependents
                                              .map((dependent) =>
                                                  t(dependent.translation_key),
                                              )
                                              .join(', '),
                                      })
                                    : undefined;

                                return (
                                    <label
                                        key={permission.value}
                                        data-admin-permission-row
                                        data-disabled={locked}
                                        htmlFor={`permission-${permission.value}`}
                                    >
                                        <Checkbox
                                            id={`permission-${permission.value}`}
                                            checked={selected.includes(
                                                permission.value,
                                            )}
                                            disabled={locked}
                                            aria-disabled={locked}
                                            aria-describedby={
                                                locked
                                                    ? lockReasonId
                                                    : undefined
                                            }
                                            onCheckedChange={(checked) =>
                                                toggle(
                                                    permission.value,
                                                    checked === true,
                                                )
                                            }
                                        />
                                        <span data-admin-permission-copy>
                                            <span data-admin-permission-label>
                                                {t(permission.translation_key)}
                                                {permission.sensitive && (
                                                    <span
                                                        data-admin-sensitive-permission
                                                        title={t(
                                                            'adminUsers.sensitive',
                                                        )}
                                                    >
                                                        <ShieldAlert aria-hidden="true" />
                                                        <span className="sr-only">
                                                            {t(
                                                                'adminUsers.sensitive',
                                                            )}
                                                        </span>
                                                    </span>
                                                )}
                                            </span>
                                            {permission.requires.length > 0 && (
                                                <span
                                                    data-admin-permission-requires
                                                >
                                                    {t(
                                                        'adminUsers.requiresPermissions',
                                                    )}
                                                    {permission.requires
                                                        .map((required) =>
                                                            permissions.find(
                                                                (option) =>
                                                                    option.value ===
                                                                    required,
                                                            ),
                                                        )
                                                        .filter(
                                                            (
                                                                option,
                                                            ): option is AdminPermissionOption =>
                                                                option !==
                                                                undefined,
                                                        )
                                                        .map((option) =>
                                                            t(
                                                                option.translation_key,
                                                            ),
                                                        )
                                                        .join(', ')}
                                                </span>
                                            )}
                                            {locked && lockReason && (
                                                <span
                                                    id={lockReasonId}
                                                    data-admin-permission-lock-reason
                                                    title={lockReason}
                                                >
                                                    <LockKeyhole aria-hidden="true" />
                                                    {lockReason}
                                                </span>
                                            )}
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                    </fieldset>
                );
            })}
        </div>
    );
}
