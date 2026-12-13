import { Form, Head, Link } from '@inertiajs/react';
import UserController from '@/actions/App/Domains/Identity/Http/Controllers/Admin/UserController';
import UserStatusController from '@/actions/App/Domains/Identity/Http/Controllers/Admin/UserStatusController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { create, index as usersIndex } from '@/routes/admin/users';
import { useT } from '@/i18n';

type UserRow = {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    designation: string | null;
    is_active: boolean;
    is_self: boolean;
    roles: string[];
};

type RoleOption = { id: number; name: string; display_name: string };

type Props = {
    users: {
        data: UserRow[];
        links: { url: string | null; label: string; active: boolean }[];
        from: number | null;
        to: number | null;
        total: number;
    };
    roles: RoleOption[];
    filters: { search: string; role: number | string; status: string };
};

export default function UsersIndex({ users, roles, filters }: Props) {
    const { t, roleLabel } = useT();
    return (
        <>
            <Head title={t('users.message_a6266b7daf')} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold">
                            {t('users.message_a6266b7daf')}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('users.message_3b9652f894')}
                        </p>
                    </div>
                    <Button asChild>
                        <Link href={create()}>
                            {t('users.message_84780dffbc')}
                        </Link>
                    </Button>
                </div>

                <Form
                    {...usersIndex.form()}
                    options={{ preserveState: true, replace: true }}
                    className="grid gap-4 rounded-lg border p-4 md:grid-cols-[2fr_1fr_1fr_auto]"
                >
                    <div className="grid gap-2">
                        <Label htmlFor="search">
                            {t('users.message_3fc66676b4')}
                        </Label>
                        <Input
                            id="search"
                            name="search"
                            defaultValue={filters.search}
                            placeholder={t('users.message_506c8c9a0f')}
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="role">
                            {t('users.message_a321bda849')}
                        </Label>
                        <select
                            id="role"
                            name="role"
                            defaultValue={String(filters.role)}
                            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                        >
                            <option value="">
                                {t('users.message_2c41e95279')}
                            </option>
                            {roles.map((role) => (
                                <option key={role.id} value={role.id}>
                                    {roleLabel(role.name, role.display_name)}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="status">
                            {t('users.message_ee78303f2b')}
                        </Label>
                        <select
                            id="status"
                            name="status"
                            defaultValue={filters.status}
                            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                        >
                            <option value="">
                                {t('users.message_3ab7356c28')}
                            </option>
                            <option value="active">
                                {t('users.message_b9e86ce2c4')}
                            </option>
                            <option value="inactive">
                                {t('users.message_591617d809')}
                            </option>
                        </select>
                    </div>
                    <div className="flex items-end">
                        <Button type="submit">
                            {t('users.message_645ec3ffff')}
                        </Button>
                    </div>
                </Form>

                <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[720px] text-left text-sm">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 font-medium">
                                    {t('users.message_00c8835b24')}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {t('users.message_e986eda493')}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {t('users.message_a321bda849')}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {t('users.message_ee78303f2b')}
                                </th>
                                <th className="px-4 py-3 text-right font-medium">
                                    {t('users.message_4b6ee1be26')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {users.data.map((user) => (
                                <tr key={user.id}>
                                    <td className="px-4 py-3">
                                        <div className="font-medium">
                                            {user.name}
                                        </div>
                                        {user.designation && (
                                            <div className="text-muted-foreground">
                                                {user.designation}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div>{user.email ?? '—'}</div>
                                        <div className="text-muted-foreground">
                                            {user.phone ?? '—'}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        {user.roles.length > 0
                                            ? user.roles
                                                  .map((name) =>
                                                      roleLabel(name),
                                                  )
                                                  .join(', ')
                                            : t('users.message_24cda6ea73')}
                                    </td>
                                    <td className="px-4 py-3">
                                        {user.is_active
                                            ? t('users.message_b9e86ce2c4')
                                            : t('users.message_591617d809')}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                asChild
                                            >
                                                <Link
                                                    href={UserController.edit(
                                                        user.id,
                                                    )}
                                                >
                                                    {t(
                                                        'users.message_496e745667',
                                                    )}
                                                </Link>
                                            </Button>
                                            {user.is_active ? (
                                                <Form
                                                    {...UserStatusController.deactivate.form(
                                                        {
                                                            user: user.id,
                                                        },
                                                    )}
                                                >
                                                    <Button
                                                        type="submit"
                                                        variant="outline"
                                                        size="sm"
                                                        disabled={user.is_self}
                                                    >
                                                        {t(
                                                            'users.message_591617d809',
                                                        )}
                                                    </Button>
                                                </Form>
                                            ) : (
                                                <Form
                                                    {...UserStatusController.activate.form(
                                                        {
                                                            user: user.id,
                                                        },
                                                    )}
                                                >
                                                    <Button
                                                        type="submit"
                                                        size="sm"
                                                    >
                                                        {t(
                                                            'users.message_b9e86ce2c4',
                                                        )}
                                                    </Button>
                                                </Form>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {users.data.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-10 text-center text-muted-foreground"
                                    >
                                        {t('users.message_924cd5842f')}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <p className="text-muted-foreground">
                        {users.from ?? 0}–{users.to ?? 0} / {users.total}
                    </p>
                    <nav
                        className="flex gap-1"
                        aria-label={t('users.message_c7fa889382')}
                    >
                        {users.links.map((link, index) =>
                            link.url ? (
                                <Link
                                    key={`${link.label}-${index}`}
                                    href={link.url}
                                    preserveScroll
                                    className={`rounded border px-3 py-1.5 ${
                                        link.active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'hover:bg-muted'
                                    }`}
                                >
                                    {link.label === '&laquo; Previous'
                                        ? t('users.message_e4103b5651')
                                        : link.label === 'Next &raquo;'
                                          ? t('users.message_2daaa81f2f')
                                          : link.label}
                                </Link>
                            ) : (
                                <span
                                    key={`${link.label}-${index}`}
                                    className="rounded border px-3 py-1.5 text-muted-foreground"
                                >
                                    {link.label === '&laquo; Previous'
                                        ? t('users.message_e4103b5651')
                                        : link.label === 'Next &raquo;'
                                          ? t('users.message_2daaa81f2f')
                                          : link.label}
                                </span>
                            ),
                        )}
                    </nav>
                </div>
            </div>
        </>
    );
}
