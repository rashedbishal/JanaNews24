import { Form, Head, Link } from '@inertiajs/react';
import RoleController from '@/actions/App/Domains/Identity/Http/Controllers/Admin/RoleController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { index } from '@/routes/admin/roles';
import { useT } from '@/i18n';

type Permission = {
    id: number;
    name: string;
    action: string;
    description: string | null;
};

type Role = {
    id: number;
    name: string;
    display_name: string;
    description: string | null;
    is_system: boolean;
    permission_ids: number[];
};

export default function EditRole({
    role,
    permissionGroups,
}: {
    role: Role;
    permissionGroups: Record<string, Permission[]>;
}) {
    const { t, roleLabel, permissionLabel } = useT();
    const moduleLabels: Record<string, string> = {
        articles: t('nav.articles'),
        media: t('nav.media'),
        videos: t('nav.videos'),
        galleries: t('nav.galleries'),
        categories: t('nav.categories'),
        tags: t('nav.tags'),
        contributors: t('nav.contributors'),
        homepage: t('nav.homepage'),
        breaking_news: t('nav.breakingNews'),
        notice_strips: t('nav.noticeStrips'),
        comments: t('nav.comments'),
        advertisements: t('nav.advertising'),
        analytics: t('nav.analytics'),
        users: t('nav.users'),
        roles: t('nav.roles'),
        audit_logs: t('nav.auditLogs'),
        settings: t('nav.settings'),
    };
    return (
        <>
            <Head
                title={t('roles.message_ec63bbb1b6', {
                    p0: roleLabel(role.name, role.display_name),
                })}
            />
            <div className="mx-auto max-w-4xl space-y-6">
                <div>
                    <Button variant="link" asChild className="px-0">
                        <Link href={index()}>
                            {t('roles.message_078d2eee31')}
                        </Link>
                    </Button>
                    <h1 className="text-2xl font-semibold">
                        {roleLabel(role.name, role.display_name)}{' '}
                        {t('roles.message_33bdb7ceae')}
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {role.description ?? roleLabel(role.name)}
                        {role.is_system && t('roles.message_ac0d16cdee')}
                    </p>
                </div>

                <Form
                    {...RoleController.update.form({ role: role.id })}
                    options={{ preserveScroll: true }}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <input
                                type="hidden"
                                name="permissions_submitted"
                                value="1"
                            />
                            {Object.entries(permissionGroups).map(
                                ([module, permissions]) => (
                                    <fieldset
                                        key={module}
                                        className="space-y-3 rounded-lg border p-4"
                                    >
                                        <legend className="px-2 font-semibold">
                                            {moduleLabels[module] ?? module}
                                        </legend>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            {permissions.map((permission) => (
                                                <Label
                                                    key={permission.id}
                                                    className="flex items-start gap-3 rounded-md border p-3 font-normal"
                                                >
                                                    <Checkbox
                                                        name="permission_ids[]"
                                                        value={String(
                                                            permission.id,
                                                        )}
                                                        defaultChecked={role.permission_ids.includes(
                                                            permission.id,
                                                        )}
                                                    />
                                                    <span>
                                                        <span className="block font-medium">
                                                            {permissionLabel(
                                                                permission.name,
                                                            )}
                                                        </span>
                                                        {permission.description && (
                                                            <span className="text-xs text-muted-foreground">
                                                                {
                                                                    permission.description
                                                                }
                                                            </span>
                                                        )}
                                                    </span>
                                                </Label>
                                            ))}
                                        </div>
                                    </fieldset>
                                ),
                            )}
                            <InputError message={errors.permission_ids} />
                            <Button disabled={processing}>
                                {processing
                                    ? t('roles.message_ac14947089')
                                    : t('roles.message_f7ab261d52')}
                            </Button>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}
