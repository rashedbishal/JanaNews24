import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

type Props = {
    title: string;
    description?: string;
    icon?: LucideIcon;
    action?: ReactNode;
};

export function EmptyState({ title, description, icon: Icon, action }: Props) {
    return (
        <div className="admin-empty-state flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center">
            {Icon && (
                <span className="rounded-full bg-muted p-3 text-muted-foreground">
                    <Icon aria-hidden="true" className="size-5" />
                </span>
            )}
            <div className="space-y-1">
                <h3 className="font-medium">{title}</h3>
                {description && (
                    <p className="max-w-md text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {action}
        </div>
    );
}
