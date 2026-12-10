import { Form, Head, Link } from '@inertiajs/react';
import UserController from '@/actions/App/Domains/Identity/Http/Controllers/Admin/UserController';
import UserStatusController from '@/actions/App/Domains/Identity/Http/Controllers/Admin/UserStatusController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { create, index as usersIndex } from '@/routes/admin/users';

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

type RoleOption = { id: number; display_name: string };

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
    return (
        <>
            <Head title="কর্মী ব্যবস্থাপনা" />
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold">কর্মী ব্যবস্থাপনা</h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            কর্মী অ্যাকাউন্ট, ভূমিকা ও সক্রিয় অবস্থা পরিচালনা করুন।
                        </p>
                    </div>
                    <Button asChild>
                        <Link href={create()}>নতুন কর্মী</Link>
                    </Button>
                </div>

                <Form
                    {...usersIndex.form()}
                    options={{ preserveState: true, replace: true }}
                    className="grid gap-4 rounded-lg border p-4 md:grid-cols-[2fr_1fr_1fr_auto]"
                >
                    <div className="grid gap-2">
                        <Label htmlFor="search">নাম, ইমেইল বা ফোন</Label>
                        <Input
                            id="search"
                            name="search"
                            defaultValue={filters.search}
                            placeholder="খুঁজুন"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="role">ভূমিকা</Label>
                        <select
                            id="role"
                            name="role"
                            defaultValue={String(filters.role)}
                            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                        >
                            <option value="">সব ভূমিকা</option>
                            {roles.map((role) => (
                                <option key={role.id} value={role.id}>
                                    {role.display_name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="status">অবস্থা</Label>
                        <select
                            id="status"
                            name="status"
                            defaultValue={filters.status}
                            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                        >
                            <option value="">সব</option>
                            <option value="active">সক্রিয়</option>
                            <option value="inactive">নিষ্ক্রিয়</option>
                        </select>
                    </div>
                    <div className="flex items-end">
                        <Button type="submit">ফিল্টার</Button>
                    </div>
                </Form>

                <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[720px] text-left text-sm">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 font-medium">কর্মী</th>
                                <th className="px-4 py-3 font-medium">
                                    যোগাযোগ
                                </th>
                                <th className="px-4 py-3 font-medium">ভূমিকা</th>
                                <th className="px-4 py-3 font-medium">অবস্থা</th>
                                <th className="px-4 py-3 text-right font-medium">
                                    কাজ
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
                                            ? user.roles.join(', ')
                                            : 'ভূমিকা নেই'}
                                    </td>
                                    <td className="px-4 py-3">
                                        {user.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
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
                                                    সম্পাদনা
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
                                                        নিষ্ক্রিয়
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
                                                        সক্রিয়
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
                                        কোনো কর্মী পাওয়া যায়নি।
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
                    <nav className="flex gap-1" aria-label="পৃষ্ঠা নির্বাচন">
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
                                        ? 'আগের'
                                        : link.label === 'Next &raquo;'
                                          ? 'পরের'
                                          : link.label}
                                </Link>
                            ) : (
                                <span
                                    key={`${link.label}-${index}`}
                                    className="rounded border px-3 py-1.5 text-muted-foreground"
                                >
                                    {link.label === '&laquo; Previous'
                                        ? 'আগের'
                                        : link.label === 'Next &raquo;'
                                          ? 'পরের'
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
