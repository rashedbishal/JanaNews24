import { Form, Head, Link } from '@inertiajs/react';
import RoleController from '@/actions/App/Domains/Identity/Http/Controllers/Admin/RoleController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { index } from '@/routes/admin/roles';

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

const moduleLabels: Record<string, string> = {
    articles: 'সংবাদ',
    media: 'মিডিয়া',
    videos: 'ভিডিও',
    galleries: 'ছবির গ্যালারি',
    categories: 'বিভাগ',
    tags: 'ট্যাগ',
    contributors: 'অবদানকারী',
    homepage: 'হোমপেজ',
    breaking_news: 'ব্রেকিং নিউজ',
    comments: 'মন্তব্য',
    advertisements: 'বিজ্ঞাপন',
    analytics: 'পরিসংখ্যান',
    users: 'কর্মী',
    roles: 'ভূমিকা',
    audit_logs: 'অডিট লগ',
    settings: 'সেটিংস',
};

export default function EditRole({
    role,
    permissionGroups,
}: {
    role: Role;
    permissionGroups: Record<string, Permission[]>;
}) {
    return (
        <>
            <Head title={`অনুমতি · ${role.display_name}`} />
            <div className="mx-auto max-w-4xl space-y-6">
                <div>
                    <Button variant="link" asChild className="px-0">
                        <Link href={index()}>ভূমিকা তালিকায় ফিরুন</Link>
                    </Button>
                    <h1 className="text-2xl font-semibold">
                        {role.display_name} — অনুমতি
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {role.description ?? role.name}
                        {role.is_system && ' · সিস্টেম ভূমিকা'}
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
                                                            {permission.name}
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
                                {processing ? 'সংরক্ষণ হচ্ছে…' : 'অনুমতি সংরক্ষণ'}
                            </Button>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}
