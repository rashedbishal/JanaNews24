import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/admin/data-table';
import { EmptyState } from '@/components/admin/empty-state';
import { useT, type TranslationKey } from '@/i18n';
import { create, edit } from '@/routes/admin/admin-users';
import type { ManagedAdmin, StaffRoleName } from '@/types';

type Props = {
    admins: ManagedAdmin[];
};

function roleKey(role: StaffRoleName): TranslationKey {
    return `roles.${role}`;
}

export default function AdminUsersIndex({ admins }: Props) {
    const { t } = useT();

    return (
        <>
            <Head title={t('adminUsers.title')} />
            <div className="space-y-6 p-4 md:p-6">
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                        <h1 className="text-2xl font-semibold">
                            {t('adminUsers.title')}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {t('adminUsers.description')}
                        </p>
                    </div>
                    <Button asChild>
                        <Link href={create()}>{t('adminUsers.create')}</Link>
                    </Button>
                </header>

                <DataTable
                    paginator={{
                        data: admins,
                        links: [],
                        current_page: 1,
                        last_page: 1,
                        per_page: admins.length,
                        from: admins.length === 0 ? 0 : 1,
                        to: admins.length,
                        total: admins.length,
                    }}
                    rowKey={(admin) => admin.id}
                    emptyState={<EmptyState title={t('adminUsers.empty')} />}
                    columns={[
                        {
                            id: 'name',
                            header: t('adminUsers.name'),
                            cell: (admin) => (
                                <>
                                    <div className="font-medium">
                                        {admin.name}
                                    </div>
                                    <div className="break-all text-muted-foreground">
                                        {admin.email ?? admin.phone}
                                    </div>
                                </>
                            ),
                        },
                        {
                            id: 'role',
                            header: t('adminUsers.role'),
                            cell: (admin) => t(roleKey(admin.role)),
                        },
                        {
                            id: 'permissions',
                            header: t('adminUsers.permissions'),
                            cell: (admin) =>
                                admin.role === 'super_admin'
                                    ? t('adminUsers.superAdminAllPermissions')
                                    : t('adminUsers.permissionCount', {
                                          count: admin.permissions.length,
                                      }),
                        },
                        {
                            id: 'status',
                            header: t('adminUsers.status'),
                            cell: (admin) =>
                                t(
                                    admin.is_active
                                        ? 'adminUsers.active'
                                        : 'adminUsers.inactive',
                                ),
                        },
                    ]}
                    rowActions={(admin) => (
                        <Button asChild variant="outline" size="sm">
                            <Link href={edit({ user: admin.id })}>
                                {t('adminUsers.edit')}
                            </Link>
                        </Button>
                    )}
                />
            </div>
        </>
    );
}
