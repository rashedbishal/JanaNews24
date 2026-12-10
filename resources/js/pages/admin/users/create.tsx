import { Form, Head, Link } from '@inertiajs/react';
import UserController from '@/actions/App/Domains/Identity/Http/Controllers/Admin/UserController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { index } from '@/routes/admin/users';

type RoleOption = { id: number; name: string; display_name: string };
type ContributorType = { value: string; label: string };

type Props = {
    roles: RoleOption[];
    contributorTypes: ContributorType[];
};

export default function CreateUser({ roles, contributorTypes }: Props) {
    return (
        <>
            <Head title="নতুন কর্মী" />
            <div className="mx-auto max-w-3xl space-y-6">
                <div>
                    <Button variant="link" asChild className="px-0">
                        <Link href={index()}>কর্মী তালিকায় ফিরুন</Link>
                    </Button>
                    <h1 className="text-2xl font-semibold">নতুন কর্মী অ্যাকাউন্ট</h1>
                </div>

                <Form
                    {...UserController.store.form()}
                    options={{ preserveScroll: true }}
                    className="space-y-6 rounded-lg border p-5"
                >
                    {({ processing, errors }) => (
                        <>
                            <input
                                type="hidden"
                                name="roles_submitted"
                                value="1"
                            />
                            <div className="grid gap-2">
                                <Label htmlFor="name">নাম</Label>
                                <Input
                                    id="name"
                                    name="name"
                                    required
                                    maxLength={150}
                                />
                                <InputError message={errors.name} />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="email">ইমেইল</Label>
                                    <Input
                                        id="email"
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                    />
                                    <InputError message={errors.email} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="phone">ফোন</Label>
                                    <Input
                                        id="phone"
                                        name="phone"
                                        type="tel"
                                        autoComplete="tel"
                                        maxLength={20}
                                    />
                                    <InputError message={errors.phone} />
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="designation">পদবি</Label>
                                <Input
                                    id="designation"
                                    name="designation"
                                    maxLength={150}
                                />
                                <InputError message={errors.designation} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="bio">পরিচিতি</Label>
                                <textarea
                                    id="bio"
                                    name="bio"
                                    rows={4}
                                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                />
                                <InputError message={errors.bio} />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="password">পাসওয়ার্ড</Label>
                                    <Input
                                        id="password"
                                        name="password"
                                        type="password"
                                        autoComplete="new-password"
                                        required
                                    />
                                    <InputError message={errors.password} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="password_confirmation">
                                        পাসওয়ার্ড নিশ্চিত করুন
                                    </Label>
                                    <Input
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        type="password"
                                        autoComplete="new-password"
                                        required
                                    />
                                </div>
                            </div>

                            <fieldset className="space-y-3">
                                <legend className="font-medium">ভূমিকা</legend>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {roles.map((role) => (
                                        <Label
                                            key={role.id}
                                            className="flex items-center gap-2 font-normal"
                                        >
                                            <Checkbox
                                                name="roles[]"
                                                value={String(role.id)}
                                            />
                                            {role.display_name}
                                        </Label>
                                    ))}
                                </div>
                                <InputError message={errors.roles} />
                            </fieldset>

                            <fieldset className="space-y-3 border-t pt-5">
                                <legend className="font-medium">
                                    অবদানকারী প্রোফাইল
                                </legend>
                                <Label className="flex items-center gap-2 font-normal">
                                    <Checkbox
                                        name="create_contributor"
                                        value="1"
                                    />
                                    এই কর্মীর জন্য প্রোফাইল তৈরি করুন
                                </Label>
                                <div className="grid gap-2">
                                    <Label htmlFor="contributor_type">
                                        প্রোফাইলের ধরন
                                    </Label>
                                    <select
                                        id="contributor_type"
                                        name="contributor_type"
                                        defaultValue=""
                                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="">ধরন নির্বাচন করুন</option>
                                        {contributorTypes.map((type) => (
                                            <option
                                                key={type.value}
                                                value={type.value}
                                            >
                                                {type.label}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError
                                        message={errors.contributor_type}
                                    />
                                </div>
                            </fieldset>

                            <Button disabled={processing}>
                                {processing ? 'তৈরি হচ্ছে…' : 'কর্মী তৈরি করুন'}
                            </Button>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}
