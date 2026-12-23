import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { useT } from '@/i18n';

export type PageBreadcrumb = {
    title: string;
    href?: string;
};

type Props = {
    title: string;
    description?: string;
    breadcrumbs?: PageBreadcrumb[];
    actions?: ReactNode;
};

export function PageHeader({
    title,
    description,
    breadcrumbs,
    actions,
}: Props) {
    const { t } = useT();

    return (
        <header className="admin-page-header space-y-3">
            {breadcrumbs && breadcrumbs.length > 0 && (
                <nav aria-label={t('common.location')}>
                    <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
                        {breadcrumbs.map((breadcrumb, index) => (
                            <li
                                key={`${breadcrumb.title}-${index}`}
                                className="flex items-center gap-1"
                            >
                                {index > 0 && (
                                    <ChevronRight
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                )}
                                {breadcrumb.href ? (
                                    <Link
                                        href={breadcrumb.href}
                                        className="hover:text-foreground"
                                    >
                                        {breadcrumb.title}
                                    </Link>
                                ) : (
                                    <span aria-current="page">
                                        {breadcrumb.title}
                                    </span>
                                )}
                            </li>
                        ))}
                    </ol>
                </nav>
            )}
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-2xl font-semibold tracking-tight">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                {actions && (
                    <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">
                        {actions}
                    </div>
                )}
            </div>
        </header>
    );
}
