import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { edit } from '@/routes/admin/roles';
import { useT } from '@/i18n';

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
    const { t, roleLabel } = useT();
    return (
        <>
            <Head title={t('roles.message_61cd17108d')} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold">
                        {t('roles.message_61cd17108d')}
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {t('roles.message_1ae9482b34')}
                    </p>
                </div>
                <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 font-medium">
                                    {t('roles.message_a50eb33a07')}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {t('roles.message_38331291b2')}
                                </th>
                                <th className="px-4 py-3 font-medium">
                                    {t('roles.message_5f429e535b')}
                                </th>
                                <th className="px-4 py-3 text-right font-medium">
                                    {t('roles.message_56b72acfaa')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {roles.map((role) => (
                                <tr key={role.id}>
                                    <td className="px-4 py-3">
                                        <div className="font-medium">
                                            {roleLabel(
                                                role.name,
                                                role.display_name,
                                            )}
                                            {role.is_system && (
                                                <span className="ml-2 rounded bg-muted px-2 py-0.5 text-xs">
                                                    {t(
                                                        'roles.message_5f239a588c',
                                                    )}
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
                                                {t('roles.message_8a0cced7e8')}
                                            </Link>
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className="text-sm text-muted-foreground">
                    {t('roles.message_d424c5940a')}
                </p>
            </div>
        </>
    );
}
