import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { dashboard } from '@/routes/admin';
import { useT, type TranslationKey } from '@/i18n';

type Props =
    | { status: 403; description: string }
    | { status: 404 }
    | { status: 500 };

export function AdminStatusPage({ status, ...props }: Props) {
    const { t } = useT();
    const titleKey: Extract<TranslationKey, `access.${string}`> =
        status === 403
            ? 'access.forbiddenTitle'
            : status === 404
              ? 'access.notFoundTitle'
              : 'access.serverErrorTitle';
    const descriptionKey: Extract<TranslationKey, `access.${string}`> =
        status === 404
            ? 'access.notFoundDescription'
            : 'access.serverErrorDescription';
    const title = t(titleKey);
    const description =
        'description' in props ? props.description : t(descriptionKey);

    return (
        <>
            <Head title={`${status} · ${title}`} />
            <div data-admin-error-page>
                <Card>
                    <CardContent data-admin-error-content>
                        <div data-admin-error-icon>
                            <ShieldAlert aria-hidden="true" />
                        </div>
                        <p data-admin-error-code>{status}</p>
                        <h1>{title}</h1>
                        <p data-admin-error-description>{description}</p>
                        <div data-admin-error-actions>
                            <Button asChild>
                                <Link href={dashboard()}>
                                    {t('access.backToDashboard')}
                                </Link>
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => window.history.back()}
                            >
                                <ArrowLeft aria-hidden="true" />
                                {t('access.goBack')}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
