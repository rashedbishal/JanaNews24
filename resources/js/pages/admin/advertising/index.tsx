import { Form, Head, router } from '@inertiajs/react';
import { PageHeader } from '@/components/admin/page-header';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AdvertisingController from '@/actions/App/Domains/Advertising/Http/Controllers/Admin/AdvertisingController';
import type { Paginated } from '@/types';
import { toast } from 'sonner';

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

const campaignStatuses = [
    { value: 'draft', label: 'খসড়া' },
    { value: 'active', label: 'সক্রিয়' },
    { value: 'paused', label: 'স্থগিত' },
    { value: 'completed', label: 'সম্পন্ন' },
];

const adStatuses = [
    { value: 'draft', label: 'খসড়া' },
    { value: 'active', label: 'সক্রিয়' },
    { value: 'paused', label: 'স্থগিত' },
];

function Field({
    label,
    name,
    value,
    type = 'text',
    required = false,
    maxLength,
    min,
    step,
}: {
    label: string;
    name: string;
    value?: string | number | null;
    type?: string;
    required?: boolean;
    maxLength?: number;
    min?: string | number;
    step?: string | number;
}) {
    const id = `${name}-${value === undefined ? 'new' : String(value).replaceAll(/[^a-zA-Z0-9]/g, '-')}`;

    return (
        <div className="grid min-w-0 gap-1.5">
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
            />
            <InputError />
        </div>
    );
}

function SelectField({
    label,
    name,
    value,
    options,
    required = true,
}: {
    label: string;
    name: string;
    value?: string | number | null;
    options: { value: string | number; label: string }[];
    required?: boolean;
}) {
    const id = `${name}-${value === undefined ? 'new' : value}`;

    return (
        <div className="grid min-w-0 gap-1.5">
            <Label htmlFor={id}>{label}</Label>
            <select
                id={id}
                name={name}
                defaultValue={value ?? ''}
                required={required}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
                {!required && <option value="">কোনোটিই নয়</option>}
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            <InputError />
        </div>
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
    return (
        <ConfirmDialog
            trigger={
                <Button type="button" variant="destructive" size="sm">
                    মুছুন
                </Button>
            }
            title={title}
            description={description}
            confirmLabel="মুছে ফেলুন"
            onConfirm={onDelete}
        />
    );
}

function Section({
    title,
    description,
    children,
}: {
    title: string;
    description: string;
    children: import('react').ReactNode;
}) {
    return (
        <section className="space-y-4 rounded-lg border p-4 md:p-6">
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
            <Head title="বিজ্ঞাপন ব্যবস্থাপনা" />
            <div className="space-y-8">
                <PageHeader
                    title="বিজ্ঞাপন ব্যবস্থাপনা"
                    description="ক্যাম্পেইন, বিজ্ঞাপন নেটওয়ার্ক, ক্রিয়েটিভ এবং সাইটের বিজ্ঞাপন স্থান পরিচালনা করুন।"
                />

                <Section
                    title="ক্যাম্পেইন"
                    description="ক্যাম্পেইনের সময়সীমা ঢাকা সময়ে দিন; ডেটাবেসে সময় UTC-তে সংরক্ষিত হবে।"
                >
                    <Form
                        {...AdvertisingController.storeCampaign.form()}
                        options={{ preserveScroll: true }}
                        onError={showValidationError}
                        className="grid gap-3 rounded-md bg-muted/40 p-4 md:grid-cols-3"
                    >
                        <Field
                            label="ক্যাম্পেইনের নাম"
                            name="name"
                            required
                            maxLength={150}
                        />
                        <Field
                            label="বিজ্ঞাপনদাতা"
                            name="advertiser_name"
                            required
                            maxLength={150}
                        />
                        <SelectField
                            label="অবস্থা"
                            name="status"
                            options={campaignStatuses}
                            value="draft"
                        />
                        <Field
                            label="শুরু"
                            name="start_at"
                            type="datetime-local"
                        />
                        <Field
                            label="শেষ"
                            name="end_at"
                            type="datetime-local"
                        />
                        <Field
                            label="বাজেট (৳)"
                            name="budget_bdt"
                            type="number"
                            min="0"
                            step="0.01"
                        />
                        <div className="md:col-span-3">
                            <Button type="submit">ক্যাম্পেইন তৈরি</Button>
                        </div>
                    </Form>
                    <div className="space-y-3">
                        {campaigns.map((campaign) => (
                            <Form
                                key={campaign.id}
                                {...AdvertisingController.updateCampaign.form({
                                    campaign: campaign.id,
                                })}
                                options={{ preserveScroll: true }}
                                onError={showValidationError}
                                className="grid gap-3 rounded-md border p-4 md:grid-cols-3"
                            >
                                <Field
                                    label="ক্যাম্পেইনের নাম"
                                    name="name"
                                    value={campaign.name}
                                    required
                                    maxLength={150}
                                />
                                <Field
                                    label="বিজ্ঞাপনদাতা"
                                    name="advertiser_name"
                                    value={campaign.advertiser_name}
                                    required
                                    maxLength={150}
                                />
                                <SelectField
                                    label="অবস্থা"
                                    name="status"
                                    options={campaignStatuses}
                                    value={campaign.status}
                                />
                                <Field
                                    label="শুরু"
                                    name="start_at"
                                    type="datetime-local"
                                    value={campaign.start_at}
                                />
                                <Field
                                    label="শেষ"
                                    name="end_at"
                                    type="datetime-local"
                                    value={campaign.end_at}
                                />
                                <Field
                                    label="বাজেট (৳)"
                                    name="budget_bdt"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={campaign.budget_bdt}
                                />
                                <div className="flex items-center justify-between gap-3 md:col-span-3">
                                    <span className="text-sm text-muted-foreground">
                                        বিজ্ঞাপন: {campaign.advertisements_count}
                                    </span>
                                    <div className="flex gap-2">
                                        <Button type="submit" variant="outline">
                                            হালনাগাদ
                                        </Button>
                                        <DeleteAction
                                            title="ক্যাম্পেইন মুছবেন?"
                                            description="ক্যাম্পেইন মুছলে এর বিজ্ঞাপনগুলো ক্যাম্পেইনবিহীন থাকবে।"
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
                                </div>
                            </Form>
                        ))}
                    </div>
                </Section>

                <Section
                    title="বিজ্ঞাপন নেটওয়ার্ক"
                    description="এখন Google AdSense ইউনিট সমর্থিত; স্ক্রিপ্ট কেবল নেটওয়ার্ক বিজ্ঞাপন থাকলে লোড হয়।"
                >
                    <Form
                        {...AdvertisingController.storeNetwork.form()}
                        options={{ preserveScroll: true }}
                        onError={showValidationError}
                        className="grid gap-3 rounded-md bg-muted/40 p-4 md:grid-cols-3"
                    >
                        <Field
                            label="নেটওয়ার্কের নাম"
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
                            label="অবস্থা"
                            name="is_active"
                            options={[
                                { value: '1', label: 'সক্রিয়' },
                                { value: '0', label: 'নিষ্ক্রিয়' },
                            ]}
                            value="1"
                        />
                        <div className="md:col-span-3">
                            <Button type="submit">নেটওয়ার্ক তৈরি</Button>
                        </div>
                    </Form>
                    <div className="space-y-3">
                        {networks.map((network) => (
                            <Form
                                key={network.id}
                                {...AdvertisingController.updateNetwork.form({
                                    network: network.id,
                                })}
                                options={{ preserveScroll: true }}
                                onError={showValidationError}
                                className="grid gap-3 rounded-md border p-4 md:grid-cols-3"
                            >
                                <Field
                                    label="নেটওয়ার্কের নাম"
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
                                    label="অবস্থা"
                                    name="is_active"
                                    options={[
                                        { value: '1', label: 'সক্রিয়' },
                                        { value: '0', label: 'নিষ্ক্রিয়' },
                                    ]}
                                    value={network.is_active ? '1' : '0'}
                                />
                                <div className="flex justify-end gap-2 md:col-span-3">
                                    <Button type="submit" variant="outline">
                                        হালনাগাদ
                                    </Button>
                                    <DeleteAction
                                        title="নেটওয়ার্ক মুছবেন?"
                                        description="নেটওয়ার্ক মুছলে সংশ্লিষ্ট বিজ্ঞাপনে নেটওয়ার্ক সংযোগ সরবে।"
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
                            </Form>
                        ))}
                    </div>
                </Section>

                <Section
                    title="বিজ্ঞাপন"
                    description="HTML বিজ্ঞাপন sandbox iframe-এ চলে; এতে script ও parent-page access অনুমোদিত নয়।"
                >
                    <Form
                        {...AdvertisingController.storeAdvertisement.form()}
                        options={{ preserveScroll: true }}
                        onError={showValidationError}
                        className="grid gap-3 rounded-md bg-muted/40 p-4 md:grid-cols-3"
                    >
                        <Field
                            label="শিরোনাম"
                            name="title"
                            required
                            maxLength={255}
                        />
                        <SelectField
                            label="ধরন"
                            name="ad_type"
                            options={adTypes}
                            value="image_banner"
                        />
                        <SelectField
                            label="ক্যাম্পেইন"
                            name="campaign_id"
                            options={campaignChoices}
                            required={false}
                        />
                        <SelectField
                            label="ছবি"
                            name="media_id"
                            options={mediaChoices}
                            required={false}
                        />
                        <Field
                            label="গন্তব্য URL (HTTPS)"
                            name="target_url"
                            maxLength={500}
                        />
                        <SelectField
                            label="নেটওয়ার্ক"
                            name="ad_network_id"
                            options={networkChoices}
                            required={false}
                        />
                        <Field
                            label="নেটওয়ার্ক স্লট কোড"
                            name="network_slot_code"
                            maxLength={255}
                        />
                        <SelectField
                            label="অবস্থা"
                            name="status"
                            options={adStatuses}
                            value="active"
                        />
                        <div className="grid gap-1.5 md:col-span-3">
                            <Label htmlFor="html-code-new">HTML কোড</Label>
                            <textarea
                                id="html-code-new"
                                name="html_code"
                                rows={4}
                                maxLength={50000}
                                className="rounded-md border bg-background p-3 font-mono text-xs"
                            />
                            <InputError />
                        </div>
                        <div className="md:col-span-3">
                            <Button type="submit">বিজ্ঞাপন তৈরি</Button>
                        </div>
                    </Form>
                    <div className="space-y-3">
                        {advertisements.data.map((advertisement) => (
                            <Form
                                key={advertisement.id}
                                {...AdvertisingController.updateAdvertisement.form(
                                    { advertisement: advertisement.id },
                                )}
                                options={{ preserveScroll: true }}
                                onError={showValidationError}
                                className="grid gap-3 rounded-md border p-4 md:grid-cols-3"
                            >
                                <Field
                                    label="শিরোনাম"
                                    name="title"
                                    value={advertisement.title}
                                    required
                                    maxLength={255}
                                />
                                <SelectField
                                    label="ধরন"
                                    name="ad_type"
                                    options={adTypes}
                                    value={advertisement.ad_type}
                                />
                                <SelectField
                                    label="অবস্থা"
                                    name="status"
                                    options={adStatuses}
                                    value={advertisement.status}
                                />
                                <SelectField
                                    label="ক্যাম্পেইন"
                                    name="campaign_id"
                                    options={campaignChoices}
                                    value={advertisement.campaign_id}
                                    required={false}
                                />
                                <SelectField
                                    label="ছবি"
                                    name="media_id"
                                    options={mediaChoices}
                                    value={advertisement.media_id}
                                    required={false}
                                />
                                <Field
                                    label="গন্তব্য URL (HTTPS)"
                                    name="target_url"
                                    value={advertisement.target_url}
                                    maxLength={500}
                                />
                                <SelectField
                                    label="নেটওয়ার্ক"
                                    name="ad_network_id"
                                    options={networkChoices}
                                    value={advertisement.network_id}
                                    required={false}
                                />
                                <Field
                                    label="নেটওয়ার্ক স্লট কোড"
                                    name="network_slot_code"
                                    value={advertisement.network_slot_code}
                                    maxLength={255}
                                />
                                <div className="grid gap-1.5 md:col-span-3">
                                    <Label
                                        htmlFor={`html-code-${advertisement.id}`}
                                    >
                                        HTML কোড
                                    </Label>
                                    <textarea
                                        id={`html-code-${advertisement.id}`}
                                        name="html_code"
                                        defaultValue={
                                            advertisement.html_code ?? ''
                                        }
                                        rows={4}
                                        maxLength={50000}
                                        className="rounded-md border bg-background p-3 font-mono text-xs"
                                    />
                                    <InputError />
                                </div>
                                <div className="flex items-center justify-between gap-3 md:col-span-3">
                                    <span className="text-sm text-muted-foreground">
                                        {advertisement.placements_count}টি
                                        প্লেসমেন্ট ·{' '}
                                        {advertisement.campaign_name ??
                                            'ক্যাম্পেইন নেই'}
                                    </span>
                                    <div className="flex gap-2">
                                        <Button type="submit" variant="outline">
                                            হালনাগাদ
                                        </Button>
                                        <DeleteAction
                                            title="বিজ্ঞাপন মুছবেন?"
                                            description="বিজ্ঞাপনটি মুছলে এর সব প্লেসমেন্টও সরানো হবে।"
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
                                </div>
                            </Form>
                        ))}
                    </div>
                </Section>

                <Section
                    title="প্লেসমেন্ট"
                    description="প্রতিটি প্লেসমেন্টের নির্ধারিত মাপ config/ads.php থেকে নেওয়া হয়।"
                >
                    <Form
                        {...AdvertisingController.storePlacement.form()}
                        options={{ preserveScroll: true }}
                        onError={showValidationError}
                        className="grid gap-3 rounded-md bg-muted/40 p-4 md:grid-cols-3"
                    >
                        <SelectField
                            label="বিজ্ঞাপন"
                            name="advertisement_id"
                            options={adChoices}
                        />
                        <SelectField
                            label="প্লেসমেন্ট"
                            name="placement_key"
                            options={Object.entries(placementRegistry).map(
                                ([value, item]) => ({
                                    value,
                                    label: `${item.label} (${item.width}×${item.height})`,
                                }),
                            )}
                        />
                        <SelectField
                            label="পৃষ্ঠা"
                            name="page_type"
                            options={Object.entries(pageTypes).map(
                                ([value, label]) => ({ value, label }),
                            )}
                            value="all"
                        />
                        <Field
                            label="শুরু"
                            name="start_at"
                            type="datetime-local"
                        />
                        <Field
                            label="শেষ"
                            name="end_at"
                            type="datetime-local"
                        />
                        <Field
                            label="ক্রম"
                            name="display_order"
                            type="number"
                            min={0}
                            value={0}
                            required
                        />
                        <SelectField
                            label="অবস্থা"
                            name="is_active"
                            options={[
                                { value: '1', label: 'সক্রিয়' },
                                { value: '0', label: 'নিষ্ক্রিয়' },
                            ]}
                            value="1"
                        />
                        <div className="md:col-span-3">
                            <Button type="submit">প্লেসমেন্ট তৈরি</Button>
                        </div>
                    </Form>
                    <div className="space-y-3">
                        {placements.map((placement) => (
                            <Form
                                key={placement.id}
                                {...AdvertisingController.updatePlacement.form({
                                    placement: placement.id,
                                })}
                                options={{ preserveScroll: true }}
                                onError={showValidationError}
                                className="grid gap-3 rounded-md border p-4 md:grid-cols-3"
                            >
                                <SelectField
                                    label="বিজ্ঞাপন"
                                    name="advertisement_id"
                                    options={adChoices}
                                    value={placement.advertisement_id}
                                />
                                <SelectField
                                    label="প্লেসমেন্ট"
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
                                    label="পৃষ্ঠা"
                                    name="page_type"
                                    options={Object.entries(pageTypes).map(
                                        ([value, label]) => ({ value, label }),
                                    )}
                                    value={placement.page_type}
                                />
                                <Field
                                    label="শুরু"
                                    name="start_at"
                                    type="datetime-local"
                                    value={placement.start_at}
                                />
                                <Field
                                    label="শেষ"
                                    name="end_at"
                                    type="datetime-local"
                                    value={placement.end_at}
                                />
                                <Field
                                    label="ক্রম"
                                    name="display_order"
                                    type="number"
                                    min={0}
                                    value={placement.display_order}
                                    required
                                />
                                <SelectField
                                    label="অবস্থা"
                                    name="is_active"
                                    options={[
                                        { value: '1', label: 'সক্রিয়' },
                                        { value: '0', label: 'নিষ্ক্রিয়' },
                                    ]}
                                    value={placement.is_active ? '1' : '0'}
                                />
                                <div className="flex justify-end gap-2 md:col-span-3">
                                    <Button type="submit" variant="outline">
                                        হালনাগাদ
                                    </Button>
                                    <DeleteAction
                                        title="প্লেসমেন্ট মুছবেন?"
                                        description="এই প্লেসমেন্ট সাইট থেকে সরিয়ে দেওয়া হবে।"
                                        onDelete={() =>
                                            router.delete(
                                                AdvertisingController.destroyPlacement(
                                                    { placement: placement.id },
                                                ).url,
                                                { preserveScroll: true },
                                            )
                                        }
                                    />
                                </div>
                            </Form>
                        ))}
                    </div>
                </Section>
            </div>
        </>
    );
}
