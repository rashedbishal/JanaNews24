import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { edit } from '@/routes/admin/roles';

type RoleRow = {
    id: number;
    name: string;
    display_name: string;
    description: string | null;
    is_system: boolean;
    permissions_count: number;
    users_count: number;
};

export default function RolesIndex({ roles }: { roles: RoleRow[] }) {
    return (
        <>
            <Head title="ভূমিকা ও অনুমতি" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold">ভূমিকা ও অনুমতি</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        প্রতিটি ভূমিকার অনুমতি পর্যালোচনা ও হালনাগাদ করুন।
                    </p>
                </div>
                <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 font-medium">ভূমিকা</th>
                                <th className="px-4 py-3 font-medium">
                                    ব্যবহারকারী
                                </th>
                                <th className="px-4 py-3 font-medium">অনুমতি</th>
                                <th className="px-4 py-3 text-right font-medium">
                                    কাজ
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {roles.map((role) => (
                                <tr key={role.id}>
                                    <td className="px-4 py-3">
                                        <div className="font-medium">
                                            {role.display_name}
                                            {role.is_system && (
                                                <span className="ml-2 rounded bg-muted px-2 py-0.5 text-xs">
                                                    সিস্টেম
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-muted-foreground">
                                            {role.name}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        {role.users_count}
                                    </td>
                                    <td className="px-4 py-3">
                                        {role.permissions_count}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <Link href={edit(role.id)}>
                                                অনুমতি সম্পাদনা
                                            </Link>
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className="text-sm text-muted-foreground">
                    সিস্টেম ভূমিকা মুছে ফেলা যায় না।
                </p>
            </div>
        </>
    );
}
