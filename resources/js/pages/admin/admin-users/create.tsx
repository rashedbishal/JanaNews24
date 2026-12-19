import { Head } from '@inertiajs/react';
import { AdminAccountForm } from '@/components/admin/admin-account-form';
import { useT } from '@/i18n';
import type { AdminPermissionOption, StaffRoleOption } from '@/types';

type Props = {
    roles: StaffRoleOption[];
    permissions: AdminPermissionOption[];
};

export default function AdminUsersCreate({ roles, permissions }: Props) {
    const { t } = useT();

    return (
        <>
            <Head title={t('adminUsers.createTitle')} />
            <main className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
                <h1 className="text-2xl font-semibold">
                    {t('adminUsers.createTitle')}
                </h1>
                <AdminAccountForm
                    mode="create"
                    roles={roles}
                    permissions={permissions}
                />
            </main>
        </>
    );
}
