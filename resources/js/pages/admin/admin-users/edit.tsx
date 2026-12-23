import { useEffect, useState, type FormEvent } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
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
    const page = usePage<{ url: string }>();
    const [accountError, setAccountError] = useState<string>();
    const [resetDialogOpen, setResetDialogOpen] = useState(false);
    const passwordForm = useForm({
        password: '',
        password_confirmation: '',
    });
    useTrackUnsavedChanges(passwordForm.isDirty && !passwordForm.processing);

    useEffect(() => {
        const query = page.url.split('?')[1] ?? '';
        if (new URLSearchParams(query).get('resetPassword') === '1') {
            setResetDialogOpen(true);
        }
    }, [page.url]);

    function submitPasswordReset(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        passwordForm.put(resetPassword({ user: admin.id }).url, {
            onSuccess: () => {
                passwordForm.reset();
                setResetDialogOpen(false);
            },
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
            <div className="space-y-6" data-admin-user-edit>
                <header data-admin-account-edit-header>
                    <Link href={index()}>{t('adminUsers.title')}</Link>
                    <h1>
                        {t('adminUsers.editTitle')}: {admin.name}
                    </h1>
                    <p>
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

                <section data-admin-account-status-card>
                    <h2>{t('adminUsers.status')}</h2>
                    <p>
                        {t(
                            admin.is_active
                                ? 'adminUsers.active'
                                : 'adminUsers.inactive',
                        )}
                    </p>
                    <InputError message={accountError} />
                    <div>
                        <Dialog
                            open={resetDialogOpen}
                            onOpenChange={setResetDialogOpen}
                        >
                            <DialogTrigger asChild>
                                <Button type="button" variant="outline">
                                    {t('adminUsers.resetPassword')}
                                </Button>
                            </DialogTrigger>
                            <DialogContent
                                closeLabel={t('common.close')}
                                data-admin-reset-password-dialog
                            >
                                <DialogHeader>
                                    <DialogTitle>
                                        {t('adminUsers.resetPasswordTitle')}
                                    </DialogTitle>
                                    <DialogDescription>
                                        {t(
                                            'adminUsers.resetPasswordDescription',
                                        )}
                                    </DialogDescription>
                                </DialogHeader>
                                <form
                                    onSubmit={submitPasswordReset}
                                    className="space-y-4"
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
                                        <PasswordRulesChecklist
                                            password={
                                                passwordForm.data.password
                                            }
                                            rules={passwordRules}
                                        />
                                        <InputError
                                            message={
                                                passwordForm.errors.password
                                            }
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="reset-password-confirmation">
                                            {t(
                                                'adminUsers.passwordConfirmation',
                                            )}
                                        </Label>
                                        <PasswordInput
                                            id="reset-password-confirmation"
                                            autoComplete="new-password"
                                            value={
                                                passwordForm.data
                                                    .password_confirmation
                                            }
                                            onChange={(event) =>
                                                passwordForm.setData(
                                                    'password_confirmation',
                                                    event.target.value,
                                                )
                                            }
                                        />
                                        <InputError
                                            message={
                                                passwordForm.errors
                                                    .password_confirmation
                                            }
                                        />
                                    </div>
                                    <DialogFooter>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() =>
                                                setResetDialogOpen(false)
                                            }
                                        >
                                            {t('common.cancel')}
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={passwordForm.processing}
                                        >
                                            {t('adminUsers.resetPassword')}
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </DialogContent>
                        </Dialog>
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
                            descriptionClassName="admin-warning-text"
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
