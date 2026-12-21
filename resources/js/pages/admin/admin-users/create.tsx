import { Head } from '@inertiajs/react';
import { AdminAccountForm } from '@/components/admin/admin-account-form';
import { useT } from '@/i18n';
import type { AdminPermissionOption, StaffRoleOption } from '@/types';
import type { PasswordRules } from '@/components/admin/password-rules';

type Props = {
    roles: StaffRoleOption[];
    permissions: AdminPermissionOption[];
    passwordRules: PasswordRules;
    bioMaxLength: number;
};

export default function AdminUsersCreate({
    roles,
    permissions,
    passwordRules,
    bioMaxLength,
}: Props) {
    const { t } = useT();

    return (
        <>
            <Head title={t('adminUsers.createTitle')} />
            <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
                <h1 className="text-2xl font-semibold">
                    {t('adminUsers.createTitle')}
                </h1>
                <AdminAccountForm
                    mode="create"
                    roles={roles}
                    permissions={permissions}
                    passwordRules={passwordRules}
                    bioMaxLength={bioMaxLength}
                />
            </div>
        </>
    );
}
