import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { LockKeyhole, MoreHorizontal, Shield, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable } from '@/components/admin/data-table';
import { EmptyState } from '@/components/admin/empty-state';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { selectClass } from '@/lib/control-styles';
import { useInitials } from '@/hooks/use-initials';
import { useT, type TranslationKey } from '@/i18n';
import {
    create,
    edit,
    activate,
    deactivate,
    destroy,
} from '@/routes/admin/admin-users';
import type { ManagedAdmin, StaffRoleName } from '@/types';
import { formatRelativeTime } from '@/lib/relative-time';

type Props = {
    admins: ManagedAdmin[];
};

function roleKey(role: StaffRoleName): TranslationKey {
    return `roles.${role}`;
}

export default function AdminUsersIndex({ admins }: Props) {
    const { t, locale, formatDateTime } = useT();
    const getInitials = useInitials();
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all');
    const [deleteTarget, setDeleteTarget] = useState<ManagedAdmin | null>(null);

    const matches = (admin: ManagedAdmin) => {
        const query = search.trim().toLocaleLowerCase();
        const matchesSearch =
            query === '' ||
            [admin.name, admin.email, admin.phone, admin.designation]
                .filter((value): value is string => value !== null)
                .some((value) => value.toLocaleLowerCase().includes(query));
        const matchesStatus =
            status === 'all' ||
            (status === 'active' ? admin.is_active : !admin.is_active);

        return matchesSearch && matchesStatus;
    };
    const superAdmins = admins.filter(
        (admin) => admin.role === 'super_admin' && matches(admin),
    );
    const regularAdmins = admins.filter(
        (admin) => admin.role === 'admin' && matches(admin),
    );

    function deleteAccount(): void {
        if (deleteTarget) {
            router.delete(destroy({ user: deleteTarget.id }).url);
            setDeleteTarget(null);
        }
    }

    return (
        <>
            <Head title={t('adminUsers.title')} />
            <div className="space-y-6" data-admin-users>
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

                <section data-admin-account-filter-card>
                    <label>
                        <span>{t('adminUsers.search')}</span>
                        <Input
                            type="search"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.currentTarget.value)
                            }
                            placeholder={t('adminUsers.search')}
                        />
                    </label>
                    <label>
                        <span>{t('adminUsers.filterStatus')}</span>
                        <select
                            value={status}
                            onChange={(event) => {
                                const value = event.currentTarget.value;
                                if (
                                    value === 'all' ||
                                    value === 'active' ||
                                    value === 'inactive'
                                ) {
                                    setStatus(value);
                                }
                            }}
                            className={selectClass}
                        >
                            <option value="all">
                                {t('adminUsers.allStatuses')}
                            </option>
                            <option value="active">
                                {t('adminUsers.active')}
                            </option>
                            <option value="inactive">
                                {t('adminUsers.inactive')}
                            </option>
                        </select>
                    </label>
                </section>

                {superAdmins.length > 0 && (
                    <Card data-admin-super-admin-card>
                        <CardHeader>
                            <CardTitle>
                                <LockKeyhole aria-hidden="true" />
                                {t('adminUsers.superAdmins')}
                            </CardTitle>
                            <p>{t('adminUsers.superAdminReadOnly')}</p>
                        </CardHeader>
                        <CardContent>
                            {superAdmins.map((admin) => (
                                <div key={admin.id} data-admin-super-admin-row>
                                    <span data-admin-account-avatar>
                                        <Shield aria-hidden="true" />
                                    </span>
                                    <span data-admin-account-identity>
                                        <strong>{admin.name}</strong>
                                        <span>
                                            {admin.email ?? admin.phone}
                                        </span>
                                    </span>
                                    <span
                                        data-admin-account-role
                                        data-role="super_admin"
                                    >
                                        <Shield aria-hidden="true" />
                                        {t(roleKey(admin.role))}
                                    </span>
                                    <span
                                        data-admin-account-status
                                        data-status={
                                            admin.is_active
                                                ? 'active'
                                                : 'inactive'
                                        }
                                    >
                                        {t(
                                            admin.is_active
                                                ? 'adminUsers.active'
                                                : 'adminUsers.inactive',
                                        )}
                                    </span>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}

                <DataTable
                    paginator={{
                        data: regularAdmins,
                        links: [],
                        current_page: 1,
                        last_page: 1,
                        per_page: regularAdmins.length,
                        from: regularAdmins.length === 0 ? 0 : 1,
                        to: regularAdmins.length,
                        total: regularAdmins.length,
                    }}
                    rowKey={(admin) => admin.id}
                    emptyState={
                        <EmptyState
                            title={t(
                                admins.some((admin) => admin.role === 'admin')
                                    ? 'adminUsers.noMatchingAccounts'
                                    : 'adminUsers.empty',
                            )}
                            icon={UserRound}
                        />
                    }
                    columns={[
                        {
                            id: 'name',
                            header: t('adminUsers.name'),
                            cell: (admin) => (
                                <div data-admin-account-identity>
                                    <span
                                        data-admin-account-avatar
                                        aria-hidden="true"
                                    >
                                        {getInitials(admin.name)}
                                    </span>
                                    <span>
                                        <strong>{admin.name}</strong>
                                        <span>
                                            {admin.email ?? admin.phone}
                                        </span>
                                        {admin.designation && (
                                            <small>{admin.designation}</small>
                                        )}
                                    </span>
                                </div>
                            ),
                        },
                        {
                            id: 'role',
                            header: t('adminUsers.role'),
                            cell: (admin) => (
                                <span data-admin-account-role data-role="admin">
                                    {t(roleKey(admin.role))}
                                </span>
                            ),
                        },
                        {
                            id: 'permissions',
                            header: t('adminUsers.permissions'),
                            cell: (admin) => (
                                <span data-admin-account-count>
                                    {t('adminUsers.permissionCount', {
                                        count: admin.permissions.length,
                                    })}
                                </span>
                            ),
                        },
                        {
                            id: 'status',
                            header: t('adminUsers.status'),
                            cell: (admin) => (
                                <span
                                    data-admin-account-status
                                    data-status={
                                        admin.is_active ? 'active' : 'inactive'
                                    }
                                >
                                    {t(
                                        admin.is_active
                                            ? 'adminUsers.active'
                                            : 'adminUsers.inactive',
                                    )}
                                </span>
                            ),
                        },
                        {
                            id: 'last-login',
                            header: t('adminUsers.lastLogin'),
                            cell: (admin) =>
                                admin.last_login_at ? (
                                    <time
                                        title={formatDateTime(
                                            admin.last_login_at,
                                        )}
                                    >
                                        {formatRelativeTime(
                                            admin.last_login_at,
                                            locale,
                                        )}
                                    </time>
                                ) : (
                                    <span className="text-muted-foreground">
                                        —
                                    </span>
                                ),
                        },
                    ]}
                    rowActions={(admin) => (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`${t('common.actions')}: ${admin.name}`}
                                >
                                    <MoreHorizontal aria-hidden="true" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                align="end"
                                data-admin-account-row-menu
                                className="w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)]"
                                style={{
                                    position: 'fixed',
                                    right: 8,
                                    bottom: 8,
                                    left: 8,
                                    width: 'calc(100vw - 16px)',
                                    maxWidth: 'calc(100vw - 16px)',
                                    transform: 'none',
                                }}
                            >
                                <DropdownMenuItem asChild>
                                    <Link href={edit({ user: admin.id })}>
                                        {t('adminUsers.edit')}
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link
                                        href={`${edit({ user: admin.id }).url}?resetPassword=1`}
                                    >
                                        {t('adminUsers.resetPassword')}
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onSelect={() =>
                                        router.patch(
                                            (admin.is_active
                                                ? deactivate
                                                : activate)({
                                                user: admin.id,
                                            }).url,
                                        )
                                    }
                                >
                                    {t(
                                        admin.is_active
                                            ? 'adminUsers.deactivate'
                                            : 'adminUsers.activate',
                                    )}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onSelect={() => setDeleteTarget(admin)}
                                    className="text-destructive"
                                >
                                    {t('adminUsers.delete')}
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                />
                <ConfirmDialog
                    open={deleteTarget !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setDeleteTarget(null);
                        }
                    }}
                    title={t('adminUsers.confirmDeleteTitle')}
                    description={t('adminUsers.confirmDeleteDescription')}
                    confirmLabel={t('adminUsers.delete')}
                    onConfirm={deleteAccount}
                />
            </div>
        </>
    );
}
