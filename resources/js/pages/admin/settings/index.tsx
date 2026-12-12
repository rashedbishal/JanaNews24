import { useState, type FormEvent } from 'react';
import { Head, useForm } from '@inertiajs/react';
import type { FormDataKeys } from '@inertiajs/core';
import type { JSONContent } from '@tiptap/core';
import { ArticleEditor } from '@/components/editor/article-editor';
import { PageHeader } from '@/components/admin/page-header';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { update as updateSettings } from '@/routes/admin/settings';

type PageKey = 'about' | 'contact' | 'editorial_policy' | 'privacy_policy';
type GroupKey =
    | 'site'
    | 'contact'
    | 'social'
    | 'seo'
    | 'uploads'
    | 'comments'
    | 'display'
    | 'editorial'
    | 'pages';

type SettingsData = {
    site: { name: string; tagline: string; logo_media_id: number | null };
    contact: { address: string; phone: string; email: string };
    social: { facebook: string; youtube: string; x: string };
    seo: { default_meta_description: string; robots_rules: string };
    uploads: {
        max_image_mb: number | string;
        max_video_mb: number | string;
        max_document_mb: number | string;
    };
    comments: { enabled: boolean };
    display: { numerals: 'bn' | 'en'; secondary_calendar: boolean };
    editorial: {
        material_body_threshold: number | string;
        default_review_hours: number | string;
    };
    pages: Record<PageKey, { title: string; body: JSONContent }>;
};

type SettingsForm = { group: GroupKey; settings: SettingsData };
type SettingsErrorKey = FormDataKeys<SettingsForm>;
type Props = { settings: SettingsData };

const groups: { key: GroupKey; label: string }[] = [
    { key: 'site', label: 'সাইট' },
    { key: 'contact', label: 'যোগাযোগ' },
    { key: 'social', label: 'সামাজিক মাধ্যম' },
    { key: 'seo', label: 'SEO' },
    { key: 'uploads', label: 'আপলোড' },
    { key: 'comments', label: 'মন্তব্য' },
    { key: 'display', label: 'প্রদর্শন' },
    { key: 'editorial', label: 'সম্পাদনা' },
    { key: 'pages', label: 'স্থির পৃষ্ঠা' },
];

const pageOptions: { key: PageKey; label: string }[] = [
    { key: 'about', label: 'আমাদের সম্পর্কে' },
    { key: 'contact', label: 'যোগাযোগ' },
    { key: 'editorial_policy', label: 'সম্পাদকীয় নীতিমালা' },
    { key: 'privacy_policy', label: 'গোপনীয়তা নীতি' },
];

export default function SiteSettingsIndex({ settings }: Props) {
    const form = useForm<SettingsForm>({ group: 'site', settings });
    const [activeGroup, setActiveGroup] = useState<GroupKey>('site');
    const [activePage, setActivePage] = useState<PageKey>('about');
    const activeSettings = form.data.settings;

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        form.setData('group', activeGroup);
        form.put(updateSettings().url, { preserveScroll: true });
    }

    function updateSite(patch: Partial<SettingsData['site']>): void {
        form.setData('settings', {
            ...activeSettings,
            site: { ...activeSettings.site, ...patch },
        });
    }

    function updateContact(patch: Partial<SettingsData['contact']>): void {
        form.setData('settings', {
            ...activeSettings,
            contact: { ...activeSettings.contact, ...patch },
        });
    }

    function updateSocial(patch: Partial<SettingsData['social']>): void {
        form.setData('settings', {
            ...activeSettings,
            social: { ...activeSettings.social, ...patch },
        });
    }

    function updateSeo(patch: Partial<SettingsData['seo']>): void {
        form.setData('settings', {
            ...activeSettings,
            seo: { ...activeSettings.seo, ...patch },
        });
    }

    function updateUploads(patch: Partial<SettingsData['uploads']>): void {
        form.setData('settings', {
            ...activeSettings,
            uploads: { ...activeSettings.uploads, ...patch },
        });
    }

    function updateComments(patch: Partial<SettingsData['comments']>): void {
        form.setData('settings', {
            ...activeSettings,
            comments: { ...activeSettings.comments, ...patch },
        });
    }

    function updateDisplay(patch: Partial<SettingsData['display']>): void {
        form.setData('settings', {
            ...activeSettings,
            display: { ...activeSettings.display, ...patch },
        });
    }

    function updateEditorial(patch: Partial<SettingsData['editorial']>): void {
        form.setData('settings', {
            ...activeSettings,
            editorial: { ...activeSettings.editorial, ...patch },
        });
    }

    function updatePage(patch: Partial<SettingsData['pages'][PageKey]>): void {
        form.setData('settings', {
            ...activeSettings,
            pages: {
                ...activeSettings.pages,
                [activePage]: {
                    ...activeSettings.pages[activePage],
                    ...patch,
                },
            },
        });
    }

    function error(field: SettingsErrorKey): string | undefined {
        return form.errors[field];
    }

    return (
        <>
            <Head title="সাইট সেটিংস" />
            <div className="space-y-6">
                <PageHeader
                    title="সাইট সেটিংস"
                    description="সাইটের পরিচিতি, নীতিমালা এবং প্রকাশনা-সংক্রান্ত মান পরিচালনা করুন।"
                />

                <div
                    role="tablist"
                    aria-label="সেটিংস বিভাগ"
                    className="flex flex-wrap gap-2 border-b pb-3"
                >
                    {groups.map((group) => (
                        <button
                            key={group.key}
                            type="button"
                            role="tab"
                            aria-selected={activeGroup === group.key}
                            onClick={() => {
                                setActiveGroup(group.key);
                                form.setData('group', group.key);
                                form.clearErrors();
                            }}
                            className={`rounded-md px-3 py-2 text-sm ${
                                activeGroup === group.key
                                    ? 'bg-primary text-primary-foreground'
                                    : 'hover:bg-muted'
                            }`}
                        >
                            {group.label}
                        </button>
                    ))}
                </div>

                <form onSubmit={submit} className="max-w-4xl space-y-6">
                    {activeGroup === 'site' && (
                        <section className="grid gap-5 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="site-name">সাইটের নাম</Label>
                                <Input
                                    id="site-name"
                                    value={activeSettings.site.name}
                                    onChange={(event) =>
                                        updateSite({
                                            name: event.target.value,
                                        })
                                    }
                                    maxLength={150}
                                    required
                                />
                                <InputError
                                    message={error('settings.site.name')}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="site-tagline">স্লোগান</Label>
                                <Input
                                    id="site-tagline"
                                    value={activeSettings.site.tagline}
                                    onChange={(event) =>
                                        updateSite({
                                            tagline: event.target.value,
                                        })
                                    }
                                    maxLength={255}
                                />
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="site-logo">
                                    লোগো মিডিয়া আইডি
                                </Label>
                                <Input
                                    id="site-logo"
                                    type="number"
                                    min={1}
                                    value={
                                        activeSettings.site.logo_media_id ?? ''
                                    }
                                    onChange={(event) =>
                                        updateSite({
                                            logo_media_id:
                                                event.target.value === ''
                                                    ? null
                                                    : Number(
                                                          event.target.value,
                                                      ),
                                        })
                                    }
                                />
                                <InputError
                                    message={error(
                                        'settings.site.logo_media_id',
                                    )}
                                />
                            </div>
                        </section>
                    )}

                    {activeGroup === 'contact' && (
                        <section className="grid gap-5">
                            <div className="grid gap-2">
                                <Label htmlFor="contact-email">
                                    যোগাযোগের ইমেইল
                                </Label>
                                <Input
                                    id="contact-email"
                                    type="email"
                                    value={activeSettings.contact.email}
                                    onChange={(event) =>
                                        updateContact({
                                            email: event.target.value,
                                        })
                                    }
                                    maxLength={191}
                                />
                                <InputError
                                    message={error('settings.contact.email')}
                                />
                                <p className="text-sm text-muted-foreground">
                                    এই ঠিকানায় যোগাযোগ ফর্মের বার্তা পাঠানো হবে।
                                </p>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="contact-phone">ফোন</Label>
                                <Input
                                    id="contact-phone"
                                    value={activeSettings.contact.phone}
                                    onChange={(event) =>
                                        updateContact({
                                            phone: event.target.value,
                                        })
                                    }
                                    maxLength={50}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="contact-address">ঠিকানা</Label>
                                <textarea
                                    id="contact-address"
                                    value={activeSettings.contact.address}
                                    onChange={(event) =>
                                        updateContact({
                                            address: event.target.value,
                                        })
                                    }
                                    maxLength={500}
                                    rows={3}
                                    className="rounded-md border bg-background px-3 py-2 text-sm"
                                />
                            </div>
                        </section>
                    )}

                    {activeGroup === 'social' && (
                        <section className="grid gap-5">
                            {(
                                [
                                    ['facebook', 'Facebook'],
                                    ['youtube', 'YouTube'],
                                    ['x', 'X'],
                                ] as const
                            ).map(([key, label]) => (
                                <div key={key} className="grid gap-2">
                                    <Label htmlFor={`social-${key}`}>
                                        {label}
                                    </Label>
                                    <Input
                                        id={`social-${key}`}
                                        type="url"
                                        value={activeSettings.social[key]}
                                        onChange={(event) =>
                                            updateSocial({
                                                [key]: event.target.value,
                                            })
                                        }
                                        maxLength={255}
                                        placeholder="https://"
                                    />
                                    <InputError
                                        message={error(
                                            `settings.social.${key}`,
                                        )}
                                    />
                                </div>
                            ))}
                        </section>
                    )}

                    {activeGroup === 'seo' && (
                        <section className="grid gap-5">
                            <div className="grid gap-2">
                                <Label htmlFor="seo-description">
                                    ডিফল্ট মেটা বিবরণ
                                </Label>
                                <textarea
                                    id="seo-description"
                                    value={
                                        activeSettings.seo
                                            .default_meta_description
                                    }
                                    onChange={(event) =>
                                        updateSeo({
                                            default_meta_description:
                                                event.target.value,
                                        })
                                    }
                                    maxLength={320}
                                    rows={3}
                                    className="rounded-md border bg-background px-3 py-2 text-sm"
                                />
                                <InputError
                                    message={error(
                                        'settings.seo.default_meta_description',
                                    )}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="robots-rules">
                                    Robots.txt নিয়ম
                                </Label>
                                <textarea
                                    id="robots-rules"
                                    value={activeSettings.seo.robots_rules}
                                    onChange={(event) =>
                                        updateSeo({
                                            robots_rules: event.target.value,
                                        })
                                    }
                                    rows={6}
                                    className="rounded-md border bg-background px-3 py-2 font-mono text-sm"
                                />
                            </div>
                        </section>
                    )}

                    {activeGroup === 'uploads' && (
                        <section className="grid gap-5 sm:grid-cols-3">
                            {(
                                [
                                    ['max_image_mb', 'ছবি (MB)'],
                                    ['max_video_mb', 'ভিডিও (MB)'],
                                    ['max_document_mb', 'ডকুমেন্ট (MB)'],
                                ] as const
                            ).map(([key, label]) => (
                                <div key={key} className="grid gap-2">
                                    <Label htmlFor={`upload-${key}`}>
                                        {label}
                                    </Label>
                                    <Input
                                        id={`upload-${key}`}
                                        type="number"
                                        min={1}
                                        value={activeSettings.uploads[key]}
                                        onChange={(event) =>
                                            updateUploads({
                                                [key]: event.target.value,
                                            })
                                        }
                                        required
                                    />
                                    <InputError
                                        message={error(
                                            `settings.uploads.${key}`,
                                        )}
                                    />
                                </div>
                            ))}
                        </section>
                    )}

                    {activeGroup === 'comments' && (
                        <label className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                checked={activeSettings.comments.enabled}
                                onChange={(event) =>
                                    updateComments({
                                        enabled: event.target.checked,
                                    })
                                }
                                className="size-4 accent-primary"
                            />
                            <span className="text-sm">
                                সাইটজুড়ে পাঠকের মন্তব্য চালু রাখুন
                            </span>
                        </label>
                    )}

                    {activeGroup === 'display' && (
                        <section className="grid gap-5">
                            <div className="grid gap-2">
                                <Label htmlFor="display-numerals">
                                    অঙ্কের ধরন
                                </Label>
                                <select
                                    id="display-numerals"
                                    value={activeSettings.display.numerals}
                                    onChange={(event) =>
                                        updateDisplay({
                                            numerals:
                                                event.target.value === 'en'
                                                    ? 'en'
                                                    : 'bn',
                                        })
                                    }
                                    className="h-10 rounded-md border bg-background px-3"
                                >
                                    <option value="bn">বাংলা অঙ্ক</option>
                                    <option value="en">ইংরেজি অঙ্ক</option>
                                </select>
                            </div>
                            <label className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    checked={
                                        activeSettings.display
                                            .secondary_calendar
                                    }
                                    onChange={(event) =>
                                        updateDisplay({
                                            secondary_calendar:
                                                event.target.checked,
                                        })
                                    }
                                    className="size-4 accent-primary"
                                />
                                <span className="text-sm">
                                    বাংলা সনের তারিখ দেখান
                                </span>
                            </label>
                        </section>
                    )}

                    {activeGroup === 'editorial' && (
                        <section className="grid gap-5 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="editorial-threshold">
                                    বড় সম্পাদনার সীমা (০–১)
                                </Label>
                                <Input
                                    id="editorial-threshold"
                                    type="number"
                                    min={0}
                                    max={1}
                                    step="0.01"
                                    value={
                                        activeSettings.editorial
                                            .material_body_threshold
                                    }
                                    onChange={(event) =>
                                        updateEditorial({
                                            material_body_threshold:
                                                event.target.value,
                                        })
                                    }
                                    required
                                />
                                <InputError
                                    message={error(
                                        'settings.editorial.material_body_threshold',
                                    )}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="editorial-review-hours">
                                    ডিফল্ট পর্যালোচনা সময় (ঘণ্টা)
                                </Label>
                                <Input
                                    id="editorial-review-hours"
                                    type="number"
                                    min={1}
                                    max={168}
                                    value={
                                        activeSettings.editorial
                                            .default_review_hours
                                    }
                                    onChange={(event) =>
                                        updateEditorial({
                                            default_review_hours:
                                                event.target.value,
                                        })
                                    }
                                    required
                                />
                                <InputError
                                    message={error(
                                        'settings.editorial.default_review_hours',
                                    )}
                                />
                            </div>
                        </section>
                    )}

                    {activeGroup === 'pages' && (
                        <section className="space-y-5">
                            <div className="flex flex-wrap gap-2">
                                {pageOptions.map((page) => (
                                    <Button
                                        key={page.key}
                                        type="button"
                                        variant={
                                            activePage === page.key
                                                ? 'default'
                                                : 'outline'
                                        }
                                        onClick={() => setActivePage(page.key)}
                                    >
                                        {page.label}
                                    </Button>
                                ))}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="page-title">পৃষ্ঠার শিরোনাম</Label>
                                <Input
                                    id="page-title"
                                    value={
                                        activeSettings.pages[activePage].title
                                    }
                                    onChange={(event) =>
                                        updatePage({
                                            title: event.target.value,
                                        })
                                    }
                                    maxLength={150}
                                    required
                                />
                                <InputError
                                    message={error(
                                        `settings.pages.${activePage}.title`,
                                    )}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label>পৃষ্ঠার লেখা</Label>
                                <ArticleEditor
                                    value={
                                        activeSettings.pages[activePage].body
                                    }
                                    onChange={(body) => updatePage({ body })}
                                    placeholder="পৃষ্ঠার লেখা লিখুন…"
                                    error={error(
                                        `settings.pages.${activePage}.body`,
                                    )}
                                />
                            </div>
                        </section>
                    )}

                    <div className="flex items-center gap-3 border-t pt-4">
                        <Button disabled={form.processing}>
                            {form.processing
                                ? 'সংরক্ষণ হচ্ছে…'
                                : 'পরিবর্তন সংরক্ষণ'}
                        </Button>
                        {form.errors.group && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {form.errors.group}
                            </p>
                        )}
                    </div>
                </form>
            </div>
        </>
    );
}
