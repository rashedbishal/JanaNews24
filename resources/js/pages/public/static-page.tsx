import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import {
    ArticleBody,
    type ArticleBodyContent,
} from '@/components/public/article-body';
import { SeoHead } from '@/components/public/seo-head';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { store as submitContact } from '@/routes/public/contact';
import type { SeoMetadata } from '@/types/public';

type Props = {
    page: {
        slug: string;
        title: string;
        body: ArticleBodyContent;
        has_body: boolean;
    };
    contact: {
        address: string;
        phone: string;
        email: string;
        form_enabled: boolean;
    };
    seo: SeoMetadata;
};

export default function PublicStaticPage({ page, contact, seo }: Props) {
    const form = useForm({ name: '', email: '', message: '', website: '' });

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        form.post(submitContact().url, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    }

    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto min-h-[55svh] max-w-4xl space-y-6 px-5 py-10">
                <h1 className="text-3xl font-bold">{page.title}</h1>
                {page.has_body ? (
                    <ArticleBody content={page.body} />
                ) : (
                    <p className="text-muted-foreground">
                        এই পৃষ্ঠার তথ্য শিগগিরই প্রকাশ করা হবে।
                    </p>
                )}

                {page.slug === 'contact' && (
                    <section className="space-y-6 border-t pt-6">
                        <div className="space-y-2 text-sm">
                            {contact.address && <p>{contact.address}</p>}
                            {contact.phone && <p>ফোন: {contact.phone}</p>}
                            {contact.email && <p>ইমেইল: {contact.email}</p>}
                        </div>
                        {contact.form_enabled ? (
                            <form
                                onSubmit={submit}
                                className="max-w-xl space-y-4"
                            >
                                <div className="grid gap-2">
                                    <Label htmlFor="contact-name">নাম</Label>
                                    <Input
                                        id="contact-name"
                                        autoComplete="name"
                                        value={form.data.name}
                                        onChange={(event) =>
                                            form.setData(
                                                'name',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={150}
                                        required
                                        aria-invalid={Boolean(form.errors.name)}
                                    />
                                    <InputError message={form.errors.name} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="contact-email">ইমেইল</Label>
                                    <Input
                                        id="contact-email"
                                        type="email"
                                        autoComplete="email"
                                        value={form.data.email}
                                        onChange={(event) =>
                                            form.setData(
                                                'email',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={191}
                                        required
                                        aria-invalid={Boolean(
                                            form.errors.email,
                                        )}
                                    />
                                    <InputError message={form.errors.email} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="contact-message">বার্তা</Label>
                                    <textarea
                                        id="contact-message"
                                        value={form.data.message}
                                        onChange={(event) =>
                                            form.setData(
                                                'message',
                                                event.target.value,
                                            )
                                        }
                                        rows={6}
                                        maxLength={5000}
                                        required
                                        aria-invalid={Boolean(
                                            form.errors.message,
                                        )}
                                        className="rounded-md border bg-background px-3 py-2 text-sm"
                                    />
                                    <InputError message={form.errors.message} />
                                </div>
                                <div
                                    aria-hidden="true"
                                    className="absolute -left-[10000px] h-px w-px overflow-hidden"
                                >
                                    <Label htmlFor="contact-website">
                                        ওয়েবসাইট
                                    </Label>
                                    <Input
                                        id="contact-website"
                                        tabIndex={-1}
                                        autoComplete="off"
                                        value={form.data.website}
                                        onChange={(event) =>
                                            form.setData(
                                                'website',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </div>
                                {form.wasSuccessful && (
                                    <p
                                        role="status"
                                        className="text-sm text-primary"
                                    >
                                        আপনার বার্তাটি পাঠানো হয়েছে। ধন্যবাদ।
                                    </p>
                                )}
                                <Button disabled={form.processing}>
                                    {form.processing ? 'পাঠানো হচ্ছে…' : 'বার্তা পাঠান'}
                                </Button>
                            </form>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                যোগাযোগ ফর্মটি সাময়িকভাবে বন্ধ রয়েছে।
                            </p>
                        )}
                    </section>
                )}
            </main>
        </>
    );
}
