import { router } from '@inertiajs/react';
import { toast } from 'sonner';

type Locale = 'bn' | 'en';

type Message = { text: Record<Locale, string>; reload?: boolean };

/**
 * Responses Laravel renders as its own plain page (not an Inertia page): a
 * throttled request, an expired session, maintenance mode. Inertia would show
 * them inside a modal in English. They get a short message in the page's
 * language instead. These strings are not in the CMS translation files on
 * purpose: public pages must not download those.
 */
const messages: Record<number, Message> = {
    419: {
        text: {
            bn: 'আপনার সেশনের মেয়াদ শেষ হয়েছে। পৃষ্ঠাটি আবার লোড করে চেষ্টা করুন।',
            en: 'Your session has expired. Reload the page and try again.',
        },
        reload: true,
    },
    429: {
        text: {
            bn: 'অল্প সময়ে অনেক বেশি অনুরোধ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
            en: 'Too many requests in a short time. Please wait a moment and try again.',
        },
    },
    503: {
        text: {
            bn: 'সাইটটি এখন রক্ষণাবেক্ষণে আছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
            en: 'The site is under maintenance. Please try again shortly.',
        },
    },
};

const fallback: Message = {
    text: {
        bn: 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।',
        en: 'Something went wrong. Please try again.',
    },
};

const offline: Message = {
    text: {
        bn: 'ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। সংযোগ দেখে আবার চেষ্টা করুন।',
        en: 'No internet connection. Check it and try again.',
    },
};

const reloadLabel: Record<Locale, string> = {
    bn: 'আবার লোড করুন',
    en: 'Reload',
};

export function pageLocale(root: Document = document): Locale {
    return root.documentElement.lang === 'en' ? 'en' : 'bn';
}

export function httpErrorMessage(status: number, locale: Locale): string {
    return (messages[status] ?? fallback).text[locale];
}

/** What to say when a page request never reached the server. */
export function networkErrorMessage(locale: Locale): string {
    return offline.text[locale];
}

/** Shows a translated toast instead of Inertia's raw error modal. */
export function installHttpErrorMessages(): void {
    // The request never reached the server (offline, dropped connection). Without
    // this the click appears to do nothing at all.
    router.on('networkError', (event) => {
        event.preventDefault();
        toast.error(networkErrorMessage(pageLocale()), {
            id: 'network-error',
            duration: 8000,
        });
    });

    router.on('httpException', (event) => {
        const { status } = event.detail.response;
        const locale = pageLocale();
        const message = messages[status] ?? fallback;

        event.preventDefault();
        toast.error(message.text[locale], {
            id: `http-${status}`,
            duration: 8000,
            action: message.reload
                ? {
                      label: reloadLabel[locale],
                      onClick: () => window.location.reload(),
                  }
                : undefined,
        });
    });
}
