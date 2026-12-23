import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    put: vi.fn(),
    picker: vi.fn(),
}));

vi.mock('@inertiajs/react', () => ({
    useForm: (data: unknown) => ({
        data,
        errors: {},
        processing: false,
        setData: vi.fn(),
        clearErrors: vi.fn(),
        transform: () => ({ put: mocks.put }),
    }),
    usePage: () => ({ props: { adminLocale: 'en' } }),
}));

vi.mock('@/components/admin/media-picker', () => ({
    MediaPicker: (props: { type: string; open: boolean }) => {
        mocks.picker(props);

        return createElement('div', {
            'data-media-picker-type': props.type,
            'data-media-picker-open': props.open,
        });
    },
}));

import LoginBackgroundSettings from '@/components/admin/login-background-settings';

function render(node: ReactNode): string {
    return renderToStaticMarkup(createElement('div', null, node));
}

describe('login background settings section', () => {
    it('starts clean, exposes image-only selection, and renders remove for an existing image', () => {
        mocks.picker.mockClear();
        const markup = render(
            createElement(LoginBackgroundSettings, {
                canEdit: true,
                settings: {
                    login_background_media_id: 12,
                    login_background_focal_x: 30,
                    login_background_focal_y: 70,
                    login_background_zoom: 1,
                },
                loginBackground: {
                    url: '/media/login.webp',
                    srcset: null,
                    width: 2000,
                    height: 1300,
                    focalX: 30,
                    focalY: 70,
                    zoom: 1,
                    isDefault: false,
                },
                loginBackgroundMedia: {
                    id: 12,
                    url: '/media/login.webp',
                    variants: {},
                    alt: null,
                    caption: null,
                    credit: null,
                    width: 2000,
                    height: 1300,
                    media_type: 'image',
                    original_name: 'login.webp',
                    file_size: 1200,
                },
            }),
        );

        expect(markup).toContain('data-media-picker-type="image"');
        expect(markup).toContain('Remove (use default)');
        expect(markup).toContain('disabled=""');
        expect(markup).toContain('Horizontal position (X)');
        expect(markup).toContain('Vertical position (Y)');
        expect(markup).toContain('Quick focal point positions');
        expect(markup).toContain('role="tablist"');
        expect(markup.match(/aria-pressed=/g)).toHaveLength(9);
        expect(mocks.picker).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'image', open: false }),
        );
    });
});
