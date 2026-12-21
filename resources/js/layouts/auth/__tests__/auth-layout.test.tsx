import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const pageState = vi.hoisted(() => ({
    locale: 'en',
    processing: false,
    errors: {} as Record<string, string>,
    patch: vi.fn(),
}));

vi.mock('@inertiajs/react', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@inertiajs/react')>();
    const React = await import('react');

    return {
        ...actual,
        Head: () => null,
        Form: ({
            children,
            ...props
        }: {
            children:
                | ReactNode
                | ((state: {
                      processing: boolean;
                      errors: Record<string, string>;
                  }) => ReactNode);
            action?: string;
            method?: string;
            className?: string;
        }) =>
            React.createElement(
                'form',
                { action: props.action, method: props.method },
                typeof children === 'function'
                    ? children({
                          processing: pageState.processing,
                          errors: pageState.errors,
                      })
                    : children,
            ),
        Link: ({ children, href }: { children: ReactNode; href: string }) =>
            React.createElement('a', { href }, children),
        router: {
            patch: pageState.patch,
            on: () => () => {},
        },
        usePage: () => ({
            props: { adminLocale: pageState.locale },
        }),
    };
});

import Login from '@/pages/admin/auth/login';
import ForgotPassword from '@/pages/admin/auth/forgot-password';
import ResetPassword from '@/pages/admin/auth/reset-password';
import VerifyEmail from '@/pages/admin/auth/verify-email';
import AuthSimpleLayout from '@/layouts/auth/auth-simple-layout';
import {
    LoginShell,
    bundledLoginBackground,
} from '@/components/admin/auth/login-shell';
import { AdminLocaleToggle } from '@/components/admin/admin-locale-toggle';
import { useT, t } from '@/i18n';
import { update as updateAdminLocale } from '@/routes/admin/locale';

function render(node: ReactNode): string {
    return renderToStaticMarkup(createElement('div', null, node));
}

describe('admin authentication layout', () => {
    it('keeps the form shell available when the background image is missing', () => {
        pageState.locale = 'en';
        const markup = render(
            createElement(
                LoginShell,
                {
                    variant: 'stacked',
                    background: { ...bundledLoginBackground, url: '' },
                },
                createElement('form', null, 'Login form'),
            ),
        );

        expect(markup).toContain('Login form');
        expect(markup).not.toContain('Gemini_Generated_Image');
    });

    it.each(['split', 'stacked'] as const)(
        'renders the forced %s auth variant with the focal point',
        (variant) => {
            pageState.locale = 'en';
            const markup = render(
                createElement(
                    LoginShell,
                    {
                        variant,
                        background: bundledLoginBackground,
                    },
                    createElement('form', null, 'Login form'),
                ),
            );

            expect(markup).toContain('Login form');
            if (variant === 'split') {
                expect(markup).toContain('object-position:30% 70%');
            }
            expect(markup).toContain(
                variant === 'split' ? 'grid-cols-[55fr_45fr]' : 'flex-col',
            );
        },
    );

    it('keeps the real auth layout independent of the image', () => {
        pageState.locale = 'en';
        const markup = render(
            createElement(
                AuthSimpleLayout,
                {
                    title: 'Staff login',
                    description: 'Sign in to the newsroom.',
                    background: { ...bundledLoginBackground, url: '' },
                },
                createElement('form', null, 'Login form'),
            ),
        );

        expect(markup).toContain('Login form');
        expect(markup).toContain('Staff login');
        expect(markup).not.toContain('Gemini_Generated_Image');
    });

    it('sends the existing admin locale PATCH request', () => {
        pageState.locale = 'bn';
        const { setLocale } = useT();
        render(createElement(AdminLocaleToggle));
        setLocale('en');

        expect(pageState.patch).toHaveBeenCalledWith(
            updateAdminLocale(),
            { locale: 'en' },
            { preserveScroll: true, preserveState: true },
        );
    });

    it.each(['en', 'bn'] as const)(
        'renders every admin auth page in %s',
        (locale) => {
            pageState.locale = locale;
            pageState.processing = false;
            pageState.errors = {};
            const passwordRules = {
                minLength: 12,
                requireLetters: true,
                requireMixedCase: true,
                requireNumbers: true,
                requireSymbols: true,
                uncompromised: true,
            };
            const pages = [
                render(createElement(Login, { canResetPassword: true })),
                render(createElement(ForgotPassword, {})),
                render(
                    createElement(ResetPassword, {
                        token: 'token',
                        email: 'staff@example.com',
                        passwordRules,
                    }),
                ),
                render(createElement(VerifyEmail, {})),
            ];
            const layout = render(
                createElement(
                    AuthSimpleLayout,
                    {
                        title: t('auth.loginTitle', {}, locale),
                        description: t('auth.loginDescription', {}, locale),
                    },
                    createElement('form', null, 'Login form'),
                ),
            );

            expect(pages[0]).toContain(t('auth.emailOrPhone', {}, locale));
            expect(pages[1]).toContain(t('auth.sendRecoveryLink', {}, locale));
            expect(pages[2]).toContain(t('auth.newPassword', {}, locale));
            expect(pages[3]).toContain(t('auth.verifyEmailHelp', {}, locale));
            expect(layout).toContain(t('auth.loginTitle', {}, locale));
            expect(layout).toContain(t('auth.loginDescription', {}, locale));
        },
    );

    it('keeps login field names, field errors, and a loading state', () => {
        pageState.locale = 'en';
        pageState.errors = {
            login: 'The supplied credentials are incorrect.',
            password: 'Password is required.',
        };
        pageState.processing = true;

        const markup = render(createElement(Login, { canResetPassword: true }));

        expect(markup).toContain('name="login"');
        expect(markup).toContain('name="password"');
        expect(markup).toContain('name="remember"');
        expect(markup).toContain('The supplied credentials are incorrect.');
        expect(markup).toContain('Password is required.');
        expect(markup).toContain('aria-busy="true"');
        expect(markup).toContain('animate-spin');
        expect(markup).toContain('disabled=""');
    });

    it('shows loading and disabled states on recovery and verification forms', () => {
        pageState.locale = 'en';
        pageState.processing = true;
        pageState.errors = {};
        const passwordRules = {
            minLength: 12,
            requireLetters: true,
            requireMixedCase: true,
            requireNumbers: true,
            requireSymbols: true,
            uncompromised: true,
        };
        const pages = [
            render(createElement(ForgotPassword, {})),
            render(
                createElement(ResetPassword, {
                    token: 'token',
                    email: 'staff@example.com',
                    passwordRules,
                }),
            ),
            render(createElement(VerifyEmail, {})),
        ];

        for (const markup of pages) {
            expect(markup).toContain('aria-busy="true"');
            expect(markup).toContain('animate-spin');
            expect(markup).toContain('disabled=""');
        }
    });
});
