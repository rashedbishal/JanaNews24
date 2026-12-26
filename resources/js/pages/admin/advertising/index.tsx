import { selectClass } from '@/lib/control-styles';
import { TrackFormChanges } from '@/components/admin/unsaved-changes';
import { Form, Head, router, useFormContext } from '@inertiajs/react';
import { useId, useState } from 'react';
import { PageHeader } from '@/components/admin/page-header';
import { AdminAnimatedTabs } from '@/components/admin/animated-tabs';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AdvertisingController from '@/actions/App/Domains/Advertising/Http/Controllers/Admin/AdvertisingController';
import type { Paginated } from '@/types';
import { toast } from 'sonner';
import { useT } from '@/i18n';

function showValidationError(errors: Record<string, string>): void {
    const message = Object.values(errors).find(Boolean);
    if (message) {
        toast.error(message);
    }
}

type Campaign = {
    id: number;
    name: string;
    advertiser_name: string;
    start_at: string | null;
    end_at: string | null;
    status: string;
    budget_bdt: string | null;
    advertisements_count: number;
};

type Advertisement = {
    id: number;
    title: string;
    ad_type: string;
    campaign_id: number | null;
    campaign_name: string | null;
    network_id: number | null;
    network_name: string | null;
    media_id: number | null;
    media_name: string | null;
    mobile_media_id: number | null;
    mobile_media_name: string | null;
    target_url: string | null;
    html_code: string | null;
    network_slot_code: string | null;
    status: string;
    placements_count: number;
};

type Network = {
    id: number;
    name: string;
    provider: string;
    publisher_id: string | null;
    is_active: boolean;
};

type Placement = {
    id: number;
    advertisement_id: number;
    advertisement_title: string;
    placement_key: string;
    page_type: string;
    start_at: string | null;
    end_at: string | null;
    display_order: number;
    is_active: boolean;
};

type Props = {
    canCreate: boolean;
    canEdit: boolean;
    canDelete: boolean;
    campaigns: Campaign[];
    advertisements: Paginated<Advertisement>;
    placements: Placement[];
    networks: Network[];
    campaignOptions: { id: number; name: string }[];
    networkOptions: { id: number; name: string }[];
    advertisementOptions: { id: number; title: string }[];
    mediaOptions: { id: number; original_name: string }[];
    placementRegistry: Record<
        string,
        { label: string; width: number; height: number }
    >;
    pageTypes: Record<string, string>;
    adTypes: { value: string; label: string }[];
};

function Field({
    label,
    name,
    value,
    type = 'text',
    required = false,
    maxLength,
    min,
    step,
    help,
    placeholder,
}: {
    label: string;
    name: string;
    value?: string | number | null;
    type?: string;
    required?: boolean;
    maxLength?: number;
    min?: string | number;
    step?: string | number;
    help?: string;
    placeholder?: string;
}) {
    const id = useId();
    const helpId = `${id}-help`;

    return (
        <div
            data-admin-advertising-field={name}
            className="grid min-w-0 gap-1.5"
        >
            <Label htmlFor={id}>{label}</Label>
            <Input
                id={id}
                name={name}
                type={type}
                defaultValue={value ?? ''}
                required={required}
                maxLength={maxLength}
                min={min}
                step={step}
                placeholder={placeholder}
                aria-describedby={help ? helpId : undefined}
            />
            {help && (
                <p id={helpId} className="text-xs text-muted-foreground">
                    {help}
                </p>
            )}
            <FieldError name={name} />
        </div>
    );
}

function SelectField({
    label,
    name,
    value,
    options,
    required = true,
    help,
    onChange,
}: {
    label: string;
    name: string;
    value?: string | number | null;
    options: { value: string | number; label: string }[];
    required?: boolean;
    help?: string;
    onChange?: (value: string) => void;
}) {
    const { t } = useT();
    const id = useId();
    const helpId = `${id}-help`;

    return (
        <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={id}>{label}</Label>
            <select
                id={id}
                name={name}
                defaultValue={value ?? ''}
                required={required}
                onChange={(event) => onChange?.(event.currentTarget.value)}
                aria-describedby={help ? helpId : undefined}
                data-admin-advertising-status={
                    name === 'status' ? value : undefined
                }
                data-admin-advertising-active={
                    name === 'is_active' ? value : undefined
                }
                className={`${selectClass} w-full`}
            >
                {!required && (
                    <option value="">
                        {t('advertising.message_7da05a78dd')}
                    </option>
                )}
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            {help && (
                <p id={helpId} className="text-xs text-muted-foreground">
                    {help}
                </p>
            )}
            <FieldError name={name} />
        </div>
    );
}

/** The enclosing <Form>'s error for one field. */
function FieldError({ name }: { name: string }) {
    return <InputError message={useFormContext()?.errors[name]} />;
}

type Choice = { value: string | number; label: string };

/**
 * The fields of one advertisement, shared by the "new" and "edit" forms. Only
 * the fields that matter for the chosen type are shown, each with a short
 * instruction, so nobody has to guess what to fill in.
 */
function AdvertisementFields({
    advertisement,
    idPrefix,
    campaignChoices,
    networkChoices,
    mediaChoices,
    adTypes,
    adStatuses,
}: {
    advertisement?: Advertisement;
    idPrefix: string;
    campaignChoices: Choice[];
    networkChoices: Choice[];
    mediaChoices: Choice[];
    adTypes: Choice[];
    adStatuses: Choice[];
}) {
    const { t } = useT();
    const [adType, setAdType] = useState(
        advertisement?.ad_type ?? 'image_banner',
    );
    const typeHints: Record<string, string> = {
        image_banner: t('advertising.hint.type.image_banner'),
        html_code: t('advertising.hint.type.html_code'),
        network_unit: t('advertising.hint.type.network_unit'),
    };

    return (
        <>
            <Field
                label={t('advertising.message_65789d7a47')}
                name="title"
                value={advertisement?.title}
                required
                maxLength={255}
                help={t('advertising.hint.title')}
            />
            <div
                data-admin-advertising-field="ad_type"
                className="grid min-w-0 gap-1.5"
            >
                <Label id={`${idPrefix}-type-label`}>
                    {t('advertising.message_a23d367f1c')}
                </Label>
                <div
                    role="radiogroup"
                    aria-labelledby={`${idPrefix}-type-label`}
                    className="flex flex-wrap gap-1 rounded-xl bg-muted p-1"
                >
                    {adTypes.map((option) => (
                        <label
                            key={option.value}
                            data-admin-advertising-type-option
                            data-selected={adType === option.value}
                            className="cursor-pointer"
                        >
                            <input
                                type="radio"
                                name="ad_type"
                                value={option.value}
                                required
                                checked={adType === option.value}
                                onChange={() => setAdType(String(option.value))}
                                className="sr-only"
                            />
                            <span>{option.label}</span>
                        </label>
                    ))}
                </div>
                <FieldError name="ad_type" />
            </div>
            <SelectField
                label={t('advertising.message_b14925f716')}
                name="status"
                options={adStatuses}
                value={advertisement?.status ?? 'active'}
                help={t('advertising.hint.status')}
            />
            <SelectField
                label={t('advertising.message_7ae4f70473')}
                name="campaign_id"
                options={campaignChoices}
                value={advertisement?.campaign_id}
                required={false}
                help={t('advertising.hint.campaign')}
            />
            {typeHints[adType] && (
                <p
                    role="note"
                    data-admin-advertising-type-hint={adType}
                    className="rounded-md border bg-background p-3 text-sm md:col-span-3"
                >
                    {typeHints[adType]}
                </p>
            )}
            {adType === 'image_banner' && (
                <div
                    data-admin-advertising-type-fields={adType}
                    className="grid gap-3 md:col-span-3 md:grid-cols-3"
                >
                    <SelectField
                        label={t('advertising.image.desktop')}
                        name="media_id"
                        options={mediaChoices}
                        value={advertisement?.media_id}
                        required={false}
                        help={t('advertising.hint.image.desktop')}
                    />
                    <SelectField
                        label={t('advertising.image.mobile')}
                        name="mobile_media_id"
                        options={mediaChoices}
                        value={advertisement?.mobile_media_id}
                        required={false}
                        help={t('advertising.hint.image.mobile')}
                    />
                    <Field
                        label={t('advertising.message_7da48b3b81')}
                        name="target_url"
                        value={advertisement?.target_url}
                        maxLength={500}
                        placeholder="https://"
                        help={t('advertising.hint.target')}
                    />
                </div>
            )}
            {adType === 'network_unit' && (
                <div
                    data-admin-advertising-type-fields={adType}
                    className="grid gap-3 md:col-span-3 md:grid-cols-3"
                >
                    <SelectField
                        label={t('advertising.message_8f16da38fd')}
                        name="ad_network_id"
                        options={networkChoices}
                        value={advertisement?.network_id}
                        required={false}
                        help={t('advertising.hint.network')}
                    />
                    <Field
                        label={t('advertising.message_187da5c2f5')}
                        name="network_slot_code"
                        value={advertisement?.network_slot_code}
                        maxLength={255}
                        help={t('advertising.hint.slot')}
                    />
                </div>
            )}
            {adType === 'html_code' && (
                <div
                    data-admin-advertising-type-fields={adType}
                    className="grid gap-1.5 md:col-span-3"
                >
                    <Label htmlFor={`${idPrefix}-html`}>
                        {t('advertising.message_e1dd031d7e')}
                    </Label>
                    <textarea
                        id={`${idPrefix}-html`}
                        name="html_code"
                        defaultValue={advertisement?.html_code ?? ''}
                        rows={8}
                        maxLength={50000}
                        aria-describedby={`${idPrefix}-html-help`}
                        data-admin-advertising-html
                        className="rounded-md border p-3 font-mono text-xs"
                    />
                    <p
                        id={`${idPrefix}-html-help`}
                        data-admin-advertising-sandbox-warning
                    >
                        {t('advertising.hint.html')}
                    </p>
                    <FieldError name="html_code" />
                </div>
            )}
        </>
    );
}

function DeleteAction({
    title,
    description,
    onDelete,
}: {
    title: string;
    description: string;
    onDelete: () => void;
}) {
    const { t } = useT();
    return (
        <ConfirmDialog
            trigger={
                <Button type="button" variant="destructive-outline" size="sm">
                    {t('advertising.message_3f9b7cf788')}
                </Button>
            }
            title={title}
            description={description}
            descriptionClassName="admin-advertising-delete-warning"
            confirmLabel={t('advertising.message_a8231c4496')}
            onConfirm={onDelete}
        />
    );
}

function Section({
    title,
    description,
    children,
    id,
    labelId,
    sectionName,
    hidden,
}: {
    title: string;
    description: string;
    children: import('react').ReactNode;
    id: string;
    labelId: string;
    sectionName: string;
    hidden: boolean;
}) {
    return (
        <section
            id={id}
            role="tabpanel"
            aria-labelledby={labelId}
            hidden={hidden}
            data-admin-advertising-panel={sectionName}
            className="space-y-4 rounded-lg border p-4 md:p-6"
        >
            <header>
                <h2 className="text-xl font-semibold">{title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    {description}
                </p>
            </header>
            {children}
        </section>
    );
}

export default function AdvertisingIndex({
    canCreate,
    canEdit,
    canDelete,
    campaigns,
    advertisements,
    placements,
    networks,
    campaignOptions,
    networkOptions,
    advertisementOptions,
    mediaOptions,
    placementRegistry,
    pageTypes,
    adTypes,
}: Props) {
    const { t } = useT();
    const tabs = [
        { id: 'campaigns', label: t('advertising.message_7ae4f70473') },
        { id: 'networks', label: t('advertising.message_b101547863') },
        { id: 'advertisements', label: t('advertising.message_b780ca5304') },
        { id: 'placements', label: t('advertising.message_9a62252512') },
    ] as const;
    const [activeTab, setActiveTab] =
        useState<(typeof tabs)[number]['id']>('campaigns');
    const campaignStatuses = [
        { value: 'draft', label: t('advertising.status.draft') },
        { value: 'active', label: t('advertising.status.active') },
        { value: 'paused', label: t('advertising.status.paused') },
        { value: 'completed', label: t('advertising.status.completed') },
    ];
    const adStatuses = campaignStatuses.slice(0, 3);
    const campaignChoices = campaignOptions.map((item) => ({
        value: item.id,
        label: item.name,
    }));
    const networkChoices = networkOptions.map((item) => ({
        value: item.id,
        label: item.name,
    }));
    const adChoices = advertisementOptions.map((item) => ({
        value: item.id,
        label: item.title,
    }));
    const mediaChoices = mediaOptions.map((item) => ({
        value: item.id,
        label: `${item.original_name} (#${item.id})`,
    }));

    return (
        <>
            <Head title={t('advertising.message_4eb82572ad')} />
            <div data-admin-advertising className="space-y-6">
                <PageHeader
                    title={t('advertising.message_4eb82572ad')}
                    description={t('advertising.message_6b2e5d06ac')}
                />

                <AdminAnimatedTabs
                    role="tablist"
                    aria-label={t('advertising.message_4eb82572ad')}
                    data-admin-advertising-tabs
                    onKeyDown={(event) => {
                        if (
                            event.key !== 'ArrowRight' &&
                            event.key !== 'ArrowLeft'
                        ) {
                            return;
                        }

                        event.preventDefault();
                        const currentIndex = tabs.findIndex(
                            (tab) => tab.id === activeTab,
                        );
                        const direction = event.key === 'ArrowRight' ? 1 : -1;
                        const nextIndex =
                            (currentIndex + direction + tabs.length) %
                            tabs.length;
                        const nextTab = tabs[nextIndex];
                        setActiveTab(nextTab.id);
                        document
                            .getElementById(`advertising-tab-${nextTab.id}`)
                            ?.focus();
                    }}
                >
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            id={`advertising-tab-${tab.id}`}
                            type="button"
                            role="tab"
                            data-admin-tab-trigger
                            aria-selected={activeTab === tab.id}
                            aria-controls={`advertising-panel-${tab.id}`}
                            tabIndex={activeTab === tab.id ? 0 : -1}
                            data-active={activeTab === tab.id}
                            onClick={() => setActiveTab(tab.id)}
                        >
                            {tab.label}
                        </button>
                    ))}
                </AdminAnimatedTabs>

                <Section
                    id="advertising-panel-campaigns"
                    labelId="advertising-tab-campaigns"
                    sectionName="campaigns"
                    hidden={activeTab !== 'campaigns'}
                    title={t('advertising.message_7ae4f70473')}
                    description={t('advertising.message_2a84162160')}
                >
                    {canCreate && (
                        <Form
                            {...AdvertisingController.storeCampaign.form()}
                            options={{ preserveScroll: true }}
                            onError={showValidationError}
                            setDefaultsOnSuccess
                            className="grid gap-3 rounded-md bg-muted/40 p-4 md:grid-cols-3"
                        >
                            <Field
                                label={t('advertising.message_cf3bd8b20b')}
                                name="name"
                                required
                                maxLength={150}
                            />
                            <Field
                                label={t('advertising.message_de49d1b532')}
                                name="advertiser_name"
                                required
                                maxLength={150}
                            />
                            <SelectField
                                label={t('advertising.message_b14925f716')}
                                name="status"
                                options={campaignStatuses}
                                value="draft"
                            />
                            <Field
                                label={t('advertising.message_80922c5a7a')}
                                name="start_at"
                                type="datetime-local"
                            />
                            <Field
                                label={t('advertising.message_636e04a27f')}
                                name="end_at"
                                type="datetime-local"
                            />
                            <Field
                                label={t('advertising.message_551f148cdb')}
                                name="budget_bdt"
                                type="number"
                                min="0"
                                step="0.01"
                            />
                            <div className="md:col-span-3">
                                <Button type="submit">
                                    {t('advertising.message_86ead67830')}
                                </Button>
                            </div>
                            <TrackFormChanges />
                        </Form>
                    )}
                    <div className="space-y-3">
                        {campaigns.map((campaign) => (
                            <Form
                                key={campaign.id}
                                {...AdvertisingController.updateCampaign.form({
                                    campaign: campaign.id,
                                })}
                                options={{ preserveScroll: true }}
                                onError={showValidationError}
                                setDefaultsOnSuccess
                                className="grid gap-3 rounded-md border p-4 md:grid-cols-3"
                            >
                                <fieldset
                                    disabled={!canEdit}
                                    className="contents"
                                >
                                    <Field
                                        label={t(
                                            'advertising.message_cf3bd8b20b',
                                        )}
                                        name="name"
                                        value={campaign.name}
                                        required
                                        maxLength={150}
                                    />
                                    <Field
                                        label={t(
                                            'advertising.message_de49d1b532',
                                        )}
                                        name="advertiser_name"
                                        value={campaign.advertiser_name}
                                        required
                                        maxLength={150}
                                    />
                                    <SelectField
                                        label={t(
                                            'advertising.message_b14925f716',
                                        )}
                                        name="status"
                                        options={campaignStatuses}
                                        value={campaign.status}
                                    />
                                    <Field
                                        label={t(
                                            'advertising.message_80922c5a7a',
                                        )}
                                        name="start_at"
                                        type="datetime-local"
                                        value={campaign.start_at}
                                    />
                                    <Field
                                        label={t(
                                            'advertising.message_636e04a27f',
                                        )}
                                        name="end_at"
                                        type="datetime-local"
                                        value={campaign.end_at}
                                    />
                                    <Field
                                        label={t(
                                            'advertising.message_551f148cdb',
                                        )}
                                        name="budget_bdt"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={campaign.budget_bdt}
                                    />
                                    <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-3">
                                        <span className="text-sm text-muted-foreground">
                                            {t(
                                                'advertising.message_d1f3d9adb7',
                                                {
                                                    count: campaign.advertisements_count,
                                                },
                                            )}
                                        </span>
                                        <div className="flex gap-2">
                                            {canEdit && (
                                                <Button
                                                    type="submit"
                                                    variant="outline"
                                                >
                                                    {t(
                                                        'advertising.message_4fa09cb561',
                                                    )}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </fieldset>
                                {canDelete && (
                                    <div className="flex justify-end md:col-span-3">
                                        <DeleteAction
                                            title={t(
                                                'advertising.message_9a406132ee',
                                            )}
                                            description={t(
                                                'advertising.message_d327cd04e5',
                                            )}
                                            onDelete={() =>
                                                router.delete(
                                                    AdvertisingController.destroyCampaign(
                                                        {
                                                            campaign:
                                                                campaign.id,
                                                        },
                                                    ).url,
                                                    { preserveScroll: true },
                                                )
                                            }
                                        />
                                    </div>
                                )}
                                <TrackFormChanges />
                            </Form>
                        ))}
                    </div>
                </Section>

                <Section
                    id="advertising-panel-networks"
                    labelId="advertising-tab-networks"
                    sectionName="networks"
                    hidden={activeTab !== 'networks'}
                    title={t('advertising.message_b101547863')}
                    description={t('advertising.message_7066ee555b')}
                >
                    {canCreate && (
                        <Form
                            {...AdvertisingController.storeNetwork.form()}
                            options={{ preserveScroll: true }}
                            onError={showValidationError}
                            setDefaultsOnSuccess
                            className="grid gap-3 rounded-md bg-muted/40 p-4 md:grid-cols-3"
                        >
                            <Field
                                label={t('advertising.message_1c6cd02b4f')}
                                name="name"
                                required
                                maxLength={100}
                            />
                            <input
                                type="hidden"
                                name="provider"
                                value="google_adsense"
                            />
                            <Field
                                label="Publisher ID (pub-...)"
                                name="publisher_id"
                                maxLength={100}
                            />
                            <SelectField
                                label={t('advertising.message_b14925f716')}
                                name="is_active"
                                options={[
                                    {
                                        value: '1',
                                        label: t(
                                            'advertising.message_917758f708',
                                        ),
                                    },
                                    {
                                        value: '0',
                                        label: t(
                                            'advertising.message_99ab44affd',
                                        ),
                                    },
                                ]}
                                value="1"
                            />
                            <div className="md:col-span-3">
                                <Button type="submit">
                                    {t('advertising.message_cb3cbaeaa5')}
                                </Button>
                            </div>
                            <TrackFormChanges />
                        </Form>
                    )}
                    <div className="space-y-3">
                        {networks.map((network) => (
                            <Form
                                key={network.id}
                                {...AdvertisingController.updateNetwork.form({
                                    network: network.id,
                                })}
                                options={{ preserveScroll: true }}
                                onError={showValidationError}
                                setDefaultsOnSuccess
                                className="grid gap-3 rounded-md border p-4 md:grid-cols-3"
                            >
                                <fieldset
                                    disabled={!canEdit}
                                    className="contents"
                                >
                                    <Field
                                        label={t(
                                            'advertising.message_1c6cd02b4f',
                                        )}
                                        name="name"
                                        value={network.name}
                                        required
                                        maxLength={100}
                                    />
                                    <input
                                        type="hidden"
                                        name="provider"
                                        value={network.provider}
                                    />
                                    <Field
                                        label="Publisher ID (pub-...)"
                                        name="publisher_id"
                                        value={network.publisher_id}
                                        maxLength={100}
                                    />
                                    <SelectField
                                        label={t(
                                            'advertising.message_b14925f716',
                                        )}
                                        name="is_active"
                                        options={[
                                            {
                                                value: '1',
                                                label: t(
                                                    'advertising.message_917758f708',
                                                ),
                                            },
                                            {
                                                value: '0',
                                                label: t(
                                                    'advertising.message_99ab44affd',
                                                ),
                                            },
                                        ]}
                                        value={network.is_active ? '1' : '0'}
                                    />
                                    <div className="flex justify-end gap-2 md:col-span-3">
                                        {canEdit && (
                                            <Button
                                                type="submit"
                                                variant="outline"
                                            >
                                                {t(
                                                    'advertising.message_4fa09cb561',
                                                )}
                                            </Button>
                                        )}
                                    </div>
                                </fieldset>
                                {canDelete && (
                                    <div className="flex justify-end md:col-span-3">
                                        <DeleteAction
                                            title={t(
                                                'advertising.message_64b0588ce3',
                                            )}
                                            description={t(
                                                'advertising.message_3b51ccf3a3',
                                            )}
                                            onDelete={() =>
                                                router.delete(
                                                    AdvertisingController.destroyNetwork(
                                                        { network: network.id },
                                                    ).url,
                                                    { preserveScroll: true },
                                                )
                                            }
                                        />
                                    </div>
                                )}
                                <TrackFormChanges />
                            </Form>
                        ))}
                    </div>
                </Section>

                <Section
                    id="advertising-panel-advertisements"
                    labelId="advertising-tab-advertisements"
                    sectionName="advertisements"
                    hidden={activeTab !== 'advertisements'}
                    title={t('advertising.message_b780ca5304')}
                    description={t('advertising.message_d956d1d902')}
                >
                    {canCreate && (
                        <div
                            role="note"
                            className="space-y-3 rounded-md border bg-muted/40 p-4 text-sm"
                        >
                            <h3 className="font-semibold">
                                {t('advertising.guide.title')}
                            </h3>
                            <ol className="list-decimal space-y-1 pl-5">
                                <li>{t('advertising.guide.step1')}</li>
                                <li>{t('advertising.guide.step2')}</li>
                                <li>{t('advertising.guide.step3')}</li>
                            </ol>
                            <div>
                                <p className="font-medium">
                                    {t('advertising.guide.sizes')}
                                </p>
                                <ul className="mt-1 grid gap-x-6 gap-y-0.5 text-muted-foreground sm:grid-cols-2">
                                    {Object.entries(placementRegistry).map(
                                        ([key, size]) => (
                                            <li key={key}>
                                                {size.label}: {size.width}×
                                                {size.height}
                                            </li>
                                        ),
                                    )}
                                </ul>
                                <p className="mt-2 text-muted-foreground">
                                    {t('advertising.guide.phone')}
                                </p>
                            </div>
                        </div>
                    )}
                    {canCreate && (
                        <Form
                            {...AdvertisingController.storeAdvertisement.form()}
                            options={{ preserveScroll: true }}
                            onError={showValidationError}
                            setDefaultsOnSuccess
                            className="grid gap-3 rounded-md bg-muted/40 p-4 md:grid-cols-3"
                        >
                            <AdvertisementFields
                                idPrefix="ad-new"
                                campaignChoices={campaignChoices}
                                networkChoices={networkChoices}
                                mediaChoices={mediaChoices}
                                adTypes={adTypes}
                                adStatuses={adStatuses}
                            />
                            <div className="md:col-span-3">
                                <Button type="submit">
                                    {t('advertising.message_666c3ef43d')}
                                </Button>
                            </div>
                            <TrackFormChanges />
                        </Form>
                    )}
                    <div className="space-y-3">
                        {advertisements.data.map((advertisement) => (
                            <Form
                                key={advertisement.id}
                                {...AdvertisingController.updateAdvertisement.form(
                                    { advertisement: advertisement.id },
                                )}
                                options={{ preserveScroll: true }}
                                onError={showValidationError}
                                setDefaultsOnSuccess
                                className="grid gap-3 rounded-md border p-4 md:grid-cols-3"
                            >
                                <fieldset
                                    disabled={!canEdit}
                                    className="contents"
                                >
                                    <AdvertisementFields
                                        advertisement={advertisement}
                                        idPrefix={`ad-${advertisement.id}`}
                                        campaignChoices={campaignChoices}
                                        networkChoices={networkChoices}
                                        mediaChoices={mediaChoices}
                                        adTypes={adTypes}
                                        adStatuses={adStatuses}
                                    />
                                    <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-3">
                                        <span className="text-sm text-muted-foreground">
                                            {t(
                                                'advertising.message_8224c00dbb',
                                                {
                                                    count: advertisement.placements_count,
                                                },
                                            )}{' '}
                                            {advertisement.campaign_name ??
                                                t(
                                                    'advertising.message_a278fc63b1',
                                                )}
                                        </span>
                                        <div className="flex gap-2">
                                            {canEdit && (
                                                <Button
                                                    type="submit"
                                                    variant="outline"
                                                >
                                                    {t(
                                                        'advertising.message_4fa09cb561',
                                                    )}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </fieldset>
                                {canDelete && (
                                    <div className="flex justify-end md:col-span-3">
                                        <DeleteAction
                                            title={t(
                                                'advertising.message_029df9b493',
                                            )}
                                            description={t(
                                                'advertising.message_341720c795',
                                            )}
                                            onDelete={() =>
                                                router.delete(
                                                    AdvertisingController.destroyAdvertisement(
                                                        {
                                                            advertisement:
                                                                advertisement.id,
                                                        },
                                                    ).url,
                                                    { preserveScroll: true },
                                                )
                                            }
                                        />
                                    </div>
                                )}
                                <TrackFormChanges />
                            </Form>
                        ))}
                    </div>
                </Section>

                <Section
                    id="advertising-panel-placements"
                    labelId="advertising-tab-placements"
                    sectionName="placements"
                    hidden={activeTab !== 'placements'}
                    title={t('advertising.message_9a62252512')}
                    description={t('advertising.message_a10965484c')}
                >
                    {canCreate && (
                        <Form
                            {...AdvertisingController.storePlacement.form()}
                            options={{ preserveScroll: true }}
                            onError={showValidationError}
                            setDefaultsOnSuccess
                            className="grid gap-3 rounded-md bg-muted/40 p-4 md:grid-cols-3"
                        >
                            <SelectField
                                label={t('advertising.message_b780ca5304')}
                                name="advertisement_id"
                                options={adChoices}
                            />
                            <SelectField
                                label={t('advertising.message_9a62252512')}
                                name="placement_key"
                                options={Object.entries(placementRegistry).map(
                                    ([value, item]) => ({
                                        value,
                                        label: `${item.label} (${item.width}×${item.height})`,
                                    }),
                                )}
                            />
                            <SelectField
                                label={t('advertising.message_4f0c6e9fe3')}
                                name="page_type"
                                options={Object.entries(pageTypes).map(
                                    ([value, label]) => ({ value, label }),
                                )}
                                value="all"
                            />
                            <Field
                                label={t('advertising.message_80922c5a7a')}
                                name="start_at"
                                type="datetime-local"
                            />
                            <Field
                                label={t('advertising.message_636e04a27f')}
                                name="end_at"
                                type="datetime-local"
                            />
                            <Field
                                label={t('advertising.message_985a510a7e')}
                                name="display_order"
                                type="number"
                                min={0}
                                value={0}
                                required
                            />
                            <SelectField
                                label={t('advertising.message_b14925f716')}
                                name="is_active"
                                options={[
                                    {
                                        value: '1',
                                        label: t(
                                            'advertising.message_917758f708',
                                        ),
                                    },
                                    {
                                        value: '0',
                                        label: t(
                                            'advertising.message_99ab44affd',
                                        ),
                                    },
                                ]}
                                value="1"
                            />
                            <div className="md:col-span-3">
                                <Button type="submit">
                                    {t('advertising.message_31ba9b08b4')}
                                </Button>
                            </div>
                            <TrackFormChanges />
                        </Form>
                    )}
                    <div className="space-y-3">
                        {placements.map((placement) => (
                            <Form
                                key={placement.id}
                                {...AdvertisingController.updatePlacement.form({
                                    placement: placement.id,
                                })}
                                options={{ preserveScroll: true }}
                                onError={showValidationError}
                                setDefaultsOnSuccess
                                className="grid gap-3 rounded-md border p-4 md:grid-cols-3"
                            >
                                <fieldset
                                    disabled={!canEdit}
                                    className="contents"
                                >
                                    <SelectField
                                        label={t(
                                            'advertising.message_b780ca5304',
                                        )}
                                        name="advertisement_id"
                                        options={adChoices}
                                        value={placement.advertisement_id}
                                    />
                                    <SelectField
                                        label={t(
                                            'advertising.message_9a62252512',
                                        )}
                                        name="placement_key"
                                        options={Object.entries(
                                            placementRegistry,
                                        ).map(([value, item]) => ({
                                            value,
                                            label: `${item.label} (${item.width}×${item.height})`,
                                        }))}
                                        value={placement.placement_key}
                                    />
                                    <SelectField
                                        label={t(
                                            'advertising.message_4f0c6e9fe3',
                                        )}
                                        name="page_type"
                                        options={Object.entries(pageTypes).map(
                                            ([value, label]) => ({
                                                value,
                                                label,
                                            }),
                                        )}
                                        value={placement.page_type}
                                    />
                                    <Field
                                        label={t(
                                            'advertising.message_80922c5a7a',
                                        )}
                                        name="start_at"
                                        type="datetime-local"
                                        value={placement.start_at}
                                    />
                                    <Field
                                        label={t(
                                            'advertising.message_636e04a27f',
                                        )}
                                        name="end_at"
                                        type="datetime-local"
                                        value={placement.end_at}
                                    />
                                    <Field
                                        label={t(
                                            'advertising.message_985a510a7e',
                                        )}
                                        name="display_order"
                                        type="number"
                                        min={0}
                                        value={placement.display_order}
                                        required
                                    />
                                    <SelectField
                                        label={t(
                                            'advertising.message_b14925f716',
                                        )}
                                        name="is_active"
                                        options={[
                                            {
                                                value: '1',
                                                label: t(
                                                    'advertising.message_917758f708',
                                                ),
                                            },
                                            {
                                                value: '0',
                                                label: t(
                                                    'advertising.message_99ab44affd',
                                                ),
                                            },
                                        ]}
                                        value={placement.is_active ? '1' : '0'}
                                    />
                                    <div className="flex justify-end gap-2 md:col-span-3">
                                        {canEdit && (
                                            <Button
                                                type="submit"
                                                variant="outline"
                                            >
                                                {t(
                                                    'advertising.message_4fa09cb561',
                                                )}
                                            </Button>
                                        )}
                                    </div>
                                </fieldset>
                                {canDelete && (
                                    <div className="flex justify-end md:col-span-3">
                                        <DeleteAction
                                            title={t(
                                                'advertising.message_ee85286c22',
                                            )}
                                            description={t(
                                                'advertising.message_102ae03796',
                                            )}
                                            onDelete={() =>
                                                router.delete(
                                                    AdvertisingController.destroyPlacement(
                                                        {
                                                            placement:
                                                                placement.id,
                                                        },
                                                    ).url,
                                                    { preserveScroll: true },
                                                )
                                            }
                                        />
                                    </div>
                                )}
                                <TrackFormChanges />
                            </Form>
                        ))}
                    </div>
                </Section>
            </div>
        </>
    );
}
