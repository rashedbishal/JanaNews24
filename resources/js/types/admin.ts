import type { TranslationKey } from '@/i18n';

export type AdminPermissionName =
    Extract<
        TranslationKey,
        `permissions.${string}`
    > extends `permissions.${infer Name}`
        ? Name
        : never;

export type AdminPermissionModule =
    Extract<
        TranslationKey,
        `permissionModules.${string}`
    > extends `permissionModules.${infer Module}`
        ? Module
        : never;

export type StaffRoleName = 'super_admin' | 'admin';

export type AdminPermissionOption = {
    value: AdminPermissionName;
    module: AdminPermissionModule;
    translation_key: Extract<TranslationKey, `permissions.${string}`>;
    sensitive: boolean;
    requires: AdminPermissionName[];
};

export type StaffRoleOption = {
    value: StaffRoleName;
    translation_key: Extract<TranslationKey, `roles.${string}`>;
};

export type ManagedAdmin = {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    designation: string | null;
    bio: string | null;
    role: StaffRoleName;
    is_active: boolean;
    email_verified: boolean;
    permissions: AdminPermissionName[];
    last_login_at: string | null;
};
