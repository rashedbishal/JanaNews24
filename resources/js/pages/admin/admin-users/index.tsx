import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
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
            <main className="space-y-6 p-4 md:p-6">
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

                {admins.length === 0 ? (
                    <p className="rounded-lg border p-6 text-sm text-muted-foreground">
                        {t('adminUsers.empty')}
                    </p>
                ) : (
                    <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full min-w-[42rem] text-left text-sm">
                            <thead className="bg-muted/50">
                                <tr>
                                    <th className="px-4 py-3 font-medium">
                                        {t('adminUsers.name')}
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        {t('adminUsers.role')}
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        {t('adminUsers.permissions')}
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        {t('adminUsers.status')}
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        {t('common.actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {admins.map((admin) => (
                                    <tr
                                        key={admin.id}
                                        className="border-t align-top"
                                    >
                                        <td className="px-4 py-3">
                                            <div className="font-medium">
                                                {admin.name}
                                            </div>
                                            <div className="text-muted-foreground">
                                                {admin.email ?? admin.phone}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            {t(roleKey(admin.role))}
                                        </td>
                                        <td className="px-4 py-3">
                                            {admin.role === 'super_admin'
                                                ? t(
                                                      'adminUsers.superAdminAllPermissions',
                                                  )
                                                : t(
                                                      'adminUsers.permissionCount',
                                                      {
                                                          count: admin
                                                              .permissions
                                                              .length,
                                                      },
                                                  )}
                                        </td>
                                        <td className="px-4 py-3">
                                            {t(
                                                admin.is_active
                                                    ? 'adminUsers.active'
                                                    : 'adminUsers.inactive',
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Button
                                                asChild
                                                variant="outline"
                                                size="sm"
                                            >
                                                <Link
                                                    href={edit({
                                                        user: admin.id,
                                                    })}
                                                >
                                                    {t('adminUsers.edit')}
                                                </Link>
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </main>
        </>
    );
}
