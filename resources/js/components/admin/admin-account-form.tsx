import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { TextareaField, TextField } from '@/components/admin/form-field';
import { useTrackUnsavedChanges } from '@/components/admin/unsaved-changes';
import { AdminPermissionSelector } from '@/components/admin/admin-permission-selector';
import {
    PasswordRulesChecklist,
    type PasswordRules,
} from '@/components/admin/password-rules';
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
    passwordRules: PasswordRules;
    bioMaxLength: number;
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
    useTrackUnsavedChanges(form.isDirty && !form.processing);

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();

        if (props.mode === 'create') {
            form.post(store().url);

            return;
        }

        form.put(update({ user: props.admin.id }).url);
    }

    return (
        <form onSubmit={submit} className="space-y-6" data-admin-account-form>
            <div data-admin-account-layout data-admin-account-mode={props.mode}>
                <section data-admin-account-profile-card>
                    <h2>{t('adminUsers.profile')}</h2>
                    <p data-admin-account-contact-rule>
                        {t('adminUsers.emailOrPhoneHint')}
                    </p>
                    <div
                        data-admin-account-profile-fields
                        className="grid gap-5 md:grid-cols-2"
                    >
                        <TextField
                            id="admin-name"
                            name="name"
                            label={t('adminUsers.name')}
                            required
                            error={form.errors.name}
                            autoComplete="name"
                            maxLength={150}
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                        />
                        <TextField
                            id="admin-email"
                            name="email"
                            label={t('adminUsers.email')}
                            optional
                            error={form.errors.email}
                            type="email"
                            autoComplete="email"
                            maxLength={191}
                            value={form.data.email}
                            onChange={(event) =>
                                form.setData('email', event.target.value)
                            }
                        />
                        <TextField
                            id="admin-phone"
                            name="phone"
                            label={t('adminUsers.phone')}
                            optional
                            error={form.errors.phone}
                            autoComplete="tel"
                            maxLength={20}
                            value={form.data.phone}
                            onChange={(event) =>
                                form.setData('phone', event.target.value)
                            }
                        />
                        <TextField
                            id="admin-designation"
                            name="designation"
                            label={t('adminUsers.designation')}
                            optional
                            error={form.errors.designation}

                            maxLength={150}
                            value={form.data.designation}
                            onChange={(event) =>
                                form.setData('designation', event.target.value)
                            }
                        />
                        <div data-admin-account-bio className="md:col-span-2">
                            <TextareaField
                                id="admin-bio"
                                name="bio"
                                label={t('adminUsers.bio')}
                                optional
                                error={form.errors.bio}
                                maxLength={props.bioMaxLength}
                                value={form.data.bio}
                                onChange={(event) =>
                                    form.setData('bio', event.target.value)
                                }
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="admin-role">
                                {t('adminUsers.role')}
                                <span
                                    className="ml-1 text-destructive"
                                    aria-hidden="true"
                                >
                                    *
                                </span>
                            </Label>
                            <select
                                id="admin-role"
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                value={form.data.role}
                                onChange={(event) => {
                                    const role = props.roles.find(
                                        (option) =>
                                            option.value === event.target.value,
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
                </section>

                <section data-admin-account-permissions-card>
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
                    {!isSuperAdmin && form.data.permissions.length === 0 && (
                        <p data-admin-account-no-permissions role="status">
                            {t('adminUsers.noPermissionsWarning')}
                        </p>
                    )}
                </section>

                {props.mode === 'create' && (
                    <section data-admin-account-password-card>
                        <h2>{t('adminUsers.passwordSection')}</h2>
                        <div className="grid gap-5">
                            <div className="space-y-2">
                                <Label htmlFor="admin-password">
                                    {t('adminUsers.password')}
                                    <span
                                        className="ml-1 text-destructive"
                                        aria-hidden="true"
                                    >
                                        *
                                    </span>
                                </Label>
                                <PasswordInput
                                    id="admin-password"
                                    autoComplete="new-password"
                                    value={form.data.password}
                                    onChange={(event) =>
                                        form.setData(
                                            'password',
                                            event.target.value,
                                        )
                                    }
                                />
                                <PasswordRulesChecklist
                                    password={form.data.password}
                                    rules={props.passwordRules}
                                />
                                <InputError message={form.errors.password} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="admin-password-confirmation">
                                    {t('adminUsers.passwordConfirmation')}
                                    <span
                                        className="ml-1 text-destructive"
                                        aria-hidden="true"
                                    >
                                        *
                                    </span>
                                </Label>
                                <PasswordInput
                                    id="admin-password-confirmation"
                                    autoComplete="new-password"
                                    value={form.data.password_confirmation}
                                    onChange={(event) =>
                                        form.setData(
                                            'password_confirmation',
                                            event.target.value,
                                        )
                                    }
                                />
                                <InputError
                                    message={form.errors.password_confirmation}
                                />
                            </div>
                        </div>
                    </section>
                )}
            </div>
            <div data-admin-account-savebar>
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
