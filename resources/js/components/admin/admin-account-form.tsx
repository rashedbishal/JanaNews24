import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import { AdminPermissionSelector } from '@/components/admin/admin-permission-selector';
import { useT } from '@/i18n';
import { index, store, update } from '@/routes/admin/admin-users';
import type {
    AdminPermissionName,
    AdminPermissionOption,
    ManagedAdmin,
    StaffRoleName,
    StaffRoleOption,
} from '@/types';

type AccountFormData = {
    name: string;
    email: string;
    phone: string;
    designation: string;
    bio: string;
    role: StaffRoleName;
    permissions: AdminPermissionName[];
    password: string;
    password_confirmation: string;
};

type CommonProps = {
    roles: StaffRoleOption[];
    permissions: AdminPermissionOption[];
};

type Props =
    | (CommonProps & { mode: 'create' })
    | (CommonProps & { mode: 'edit'; admin: ManagedAdmin });

function initialFormData(admin?: ManagedAdmin): AccountFormData {
    return {
        name: admin?.name ?? '',
        email: admin?.email ?? '',
        phone: admin?.phone ?? '',
        designation: admin?.designation ?? '',
        bio: admin?.bio ?? '',
        role: admin?.role ?? 'admin',
        permissions: admin?.permissions ?? [],
        password: '',
        password_confirmation: '',
    };
}

export function AdminAccountForm(props: Props) {
    const { t } = useT();
    const form = useForm<AccountFormData>(
        initialFormData(props.mode === 'edit' ? props.admin : undefined),
    );
    const isSuperAdmin = form.data.role === 'super_admin';

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();

        if (props.mode === 'create') {
            form.post(store().url);

            return;
        }

        form.put(update({ user: props.admin.id }).url);
    }

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="admin-name">{t('adminUsers.name')}</Label>
                    <Input
                        id="admin-name"
                        autoComplete="name"
                        value={form.data.name}
                        onChange={(event) =>
                            form.setData('name', event.target.value)
                        }
                    />
                    <InputError message={form.errors.name} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="admin-email">{t('adminUsers.email')}</Label>
                    <Input
                        id="admin-email"
                        type="email"
                        autoComplete="email"
                        value={form.data.email}
                        onChange={(event) =>
                            form.setData('email', event.target.value)
                        }
                    />
                    <InputError message={form.errors.email} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="admin-phone">{t('adminUsers.phone')}</Label>
                    <Input
                        id="admin-phone"
                        autoComplete="tel"
                        value={form.data.phone}
                        onChange={(event) =>
                            form.setData('phone', event.target.value)
                        }
                    />
                    <InputError message={form.errors.phone} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="admin-designation">
                        {t('adminUsers.designation')}
                    </Label>
                    <Input
                        id="admin-designation"
                        value={form.data.designation}
                        onChange={(event) =>
                            form.setData('designation', event.target.value)
                        }
                    />
                    <InputError message={form.errors.designation} />
                </div>
                <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="admin-bio">{t('adminUsers.bio')}</Label>
                    <textarea
                        id="admin-bio"
                        className="min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm"
                        value={form.data.bio}
                        onChange={(event) =>
                            form.setData('bio', event.target.value)
                        }
                    />
                    <InputError message={form.errors.bio} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="admin-role">{t('adminUsers.role')}</Label>
                    <select
                        id="admin-role"
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        value={form.data.role}
                        onChange={(event) => {
                            const role = props.roles.find(
                                (option) => option.value === event.target.value,
                            )?.value;

                            if (!role) {
                                return;
                            }

                            form.setData('role', role);

                            if (role === 'super_admin') {
                                form.setData('permissions', []);
                            }
                        }}
                    >
                        {props.roles.map((role) => (
                            <option key={role.value} value={role.value}>
                                {t(role.translation_key)}
                            </option>
                        ))}
                    </select>
                    <InputError message={form.errors.role} />
                </div>
            </div>

            <section className="space-y-3">
                <div>
                    <h2 className="font-semibold">
                        {t('adminUsers.permissions')}
                    </h2>
                    {isSuperAdmin ? (
                        <p className="text-sm text-muted-foreground">
                            {t('adminUsers.superAdminAllPermissions')}
                        </p>
                    ) : (
                        <InputError message={form.errors.permissions} />
                    )}
                </div>
                {!isSuperAdmin && (
                    <AdminPermissionSelector
                        permissions={props.permissions}
                        selected={form.data.permissions}
                        onChange={(permissions) =>
                            form.setData('permissions', permissions)
                        }
                    />
                )}
            </section>

            {props.mode === 'create' && (
                <div className="grid gap-5 md:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="admin-password">
                            {t('adminUsers.password')}
                        </Label>
                        <Input
                            id="admin-password"
                            type="password"
                            autoComplete="new-password"
                            value={form.data.password}
                            onChange={(event) =>
                                form.setData('password', event.target.value)
                            }
                        />
                        <InputError message={form.errors.password} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="admin-password-confirmation">
                            {t('adminUsers.passwordConfirmation')}
                        </Label>
                        <Input
                            id="admin-password-confirmation"
                            type="password"
                            autoComplete="new-password"
                            value={form.data.password_confirmation}
                            onChange={(event) =>
                                form.setData(
                                    'password_confirmation',
                                    event.target.value,
                                )
                            }
                        />
                    </div>
                </div>
            )}

            <InputError message={form.errors.password_confirmation} />
            <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={form.processing}>
                    {t('common.save')}
                </Button>
                <Button variant="outline" type="button" asChild>
                    <Link href={index()}>{t('common.cancel')}</Link>
                </Button>
            </div>
        </form>
    );
}
