import { useState, type FormEvent } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { AdminAccountForm } from '@/components/admin/admin-account-form';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import {
    PasswordRulesChecklist,
    type PasswordRules,
} from '@/components/admin/password-rules';
import { useTrackUnsavedChanges } from '@/components/admin/unsaved-changes';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useT } from '@/i18n';
import {
    index,
    activate,
    deactivate,
    destroy,
} from '@/routes/admin/admin-users';
import { reset as resetPassword } from '@/routes/admin/admin-users/password';
import type {
    AdminPermissionOption,
    ManagedAdmin,
    StaffRoleOption,
} from '@/types';

type Props = {
    admin: ManagedAdmin;
    roles: StaffRoleOption[];
    permissions: AdminPermissionOption[];
    passwordRules: PasswordRules;
    bioMaxLength: number;
};

export default function AdminUsersEdit({
    admin,
    roles,
    permissions,
    passwordRules,
    bioMaxLength,
}: Props) {
    const { t } = useT();
    const [accountError, setAccountError] = useState<string>();
    const passwordForm = useForm({
        password: '',
        password_confirmation: '',
    });
    useTrackUnsavedChanges(passwordForm.isDirty && !passwordForm.processing);

    function submitPasswordReset(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        passwordForm.put(resetPassword({ user: admin.id }).url, {
            onSuccess: () => passwordForm.reset(),
        });
    }

    function updateStatus(nextActive: boolean): void {
        setAccountError(undefined);
        const url = nextActive
            ? activate({ user: admin.id }).url
            : deactivate({ user: admin.id }).url;

        router.patch(
            url,
            {},
            { onError: (errors) => setAccountError(errors.account) },
        );
    }

    function deleteAccount(): void {
        setAccountError(undefined);
        router.delete(destroy({ user: admin.id }).url, {
            onError: (errors) => setAccountError(errors.account),
        });
    }

    return (
        <>
            <Head title={t('adminUsers.editTitle')} />
            <div className="mx-auto max-w-5xl space-y-8 p-4 md:p-6">
                <header className="space-y-2">
                    <Link
                        href={index()}
                        className="text-sm text-primary underline underline-offset-4"
                    >
                        {t('adminUsers.title')}
                    </Link>
                    <h1 className="text-2xl font-semibold">
                        {t('adminUsers.editTitle')}: {admin.name}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {t(
                            admin.email_verified
                                ? 'adminUsers.verified'
                                : 'adminUsers.unverified',
                        )}
                    </p>
                </header>

                <AdminAccountForm
                    mode="edit"
                    admin={admin}
                    roles={roles}
                    permissions={permissions}
                    passwordRules={passwordRules}
                    bioMaxLength={bioMaxLength}
                />
                <PasswordRulesChecklist
                    password={passwordForm.data.password}
                    rules={passwordRules}
                />

                <section className="space-y-4 rounded-lg border p-5">
                    <h2 className="text-lg font-semibold">
                        {t('adminUsers.password')}
                    </h2>
                    <form
                        onSubmit={submitPasswordReset}
                        className="grid gap-4 md:grid-cols-2"
                    >
                        <div className="space-y-2">
                            <Label htmlFor="reset-password">
                                {t('adminUsers.password')}
                            </Label>
                            <PasswordInput
                                id="reset-password"
                                autoComplete="new-password"
                                value={passwordForm.data.password}
                                onChange={(event) =>
                                    passwordForm.setData(
                                        'password',
                                        event.target.value,
                                    )
                                }
                            />
                            <InputError
                                message={passwordForm.errors.password}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="reset-password-confirmation">
                                {t('adminUsers.passwordConfirmation')}
                            </Label>
                            <PasswordInput
                                id="reset-password-confirmation"
                                autoComplete="new-password"
                                value={passwordForm.data.password_confirmation}
                                onChange={(event) =>
                                    passwordForm.setData(
                                        'password_confirmation',
                                        event.target.value,
                                    )
                                }
                            />
                            <InputError
                                message={
                                    passwordForm.errors.password_confirmation
                                }
                            />
                        </div>
                        <div className="md:col-span-2">
                            <Button
                                type="submit"
                                disabled={passwordForm.processing}
                            >
                                {t('adminUsers.resetPassword')}
                            </Button>
                        </div>
                    </form>
                </section>

                <section className="space-y-4 rounded-lg border p-5">
                    <h2 className="text-lg font-semibold">
                        {t('adminUsers.status')}
                    </h2>
                    <p>
                        {t(
                            admin.is_active
                                ? 'adminUsers.active'
                                : 'adminUsers.inactive',
                        )}
                    </p>
                    <InputError message={accountError} />
                    <div className="flex flex-wrap gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => updateStatus(!admin.is_active)}
                        >
                            {t(
                                admin.is_active
                                    ? 'adminUsers.deactivate'
                                    : 'adminUsers.activate',
                            )}
                        </Button>
                        <ConfirmDialog
                            title={t('adminUsers.confirmDeleteTitle')}
                            description={t(
                                'adminUsers.confirmDeleteDescription',
                            )}
                            confirmLabel={t('adminUsers.delete')}
                            onConfirm={deleteAccount}
                            trigger={
                                <Button type="button" variant="destructive">
                                    {t('adminUsers.delete')}
                                </Button>
                            }
                        />
                    </div>
                </section>
            </div>
        </>
    );
}
