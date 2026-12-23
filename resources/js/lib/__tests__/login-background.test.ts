import { describe, expect, it } from 'vitest';
import {
    DEFAULT_FOCAL_POINT,
    DEFAULT_ZOOM,
    FOCAL_PRESETS,
    backgroundFromMedia,
    clampZoom,
    focalPointInContainer,
    getImageSizeWarning,
    getPreviewScale,
    loginBackgroundSettingsAreDirty,
    loginBackgroundUpdatePayload,
    moveFocalPoint,
    pointerToFocalPoint,
    removeLoginBackgroundImage,
} from '@/lib/login-background';

describe('login background controls', () => {
    it('converts pointer positions to clamped image percentages', () => {
        expect(
            pointerToFocalPoint(40, 80, {
                left: 10,
                top: 20,
                width: 100,
                height: 100,
            }),
        ).toEqual({ x: 30, y: 60 });
        expect(
            pointerToFocalPoint(500, -20, {
                left: 0,
                top: 0,
                width: 100,
                height: 100,
            }),
        ).toEqual({ x: 100, y: 0 });
        expect(
            pointerToFocalPoint(
                50,
                50,
                { left: 0, top: 0, width: 100, height: 100 },
                1,
                2,
            ),
        ).toEqual({ x: 50, y: 50 });
        expect(focalPointInContainer({ x: 50, y: 50 }, 16, 9, 1, 2)).toEqual({
            x: 50,
            y: 50,
        });
    });

    it('moves the focal point by one or five percent and clamps edges', () => {
        expect(moveFocalPoint({ x: 0, y: 100 }, 'ArrowLeft')).toEqual({
            x: 0,
            y: 100,
        });
        expect(moveFocalPoint({ x: 10, y: 10 }, 'ArrowRight', true)).toEqual({
            x: 15,
            y: 10,
        });
        expect(moveFocalPoint({ x: 10, y: 10 }, 'ArrowUp')).toEqual({
            x: 10,
            y: 9,
        });
        expect(FOCAL_PRESETS['bottom-right']).toEqual({ x: 100, y: 100 });
        expect(DEFAULT_FOCAL_POINT).toEqual({ x: 30, y: 70 });
    });

    it('clamps zoom to the supported crop range', () => {
        expect(clampZoom(0.2)).toBe(1);
        expect(clampZoom(1.46)).toBe(1.5);
        expect(clampZoom(4)).toBe(3);
    });

    it('scales preview stages to fit without enlarging and preserves their ratio', () => {
        const scale = getPreviewScale(1920, 960);

        expect(scale).toBe(0.5);
        expect(1920 * scale).toBe(960);
        expect(1080 * scale).toBe(540);
        expect(getPreviewScale(390, 600)).toBe(1);
        expect(getPreviewScale(1920, 0)).toBe(0);
    });

    it('warns for small or portrait images but accepts a sufficient landscape image', () => {
        expect(getImageSizeWarning(1500, 1000)).toBe(true);
        expect(getImageSizeWarning(2000, 800)).toBe(true);
        expect(getImageSizeWarning(900, 1600)).toBe(true);
        expect(getImageSizeWarning(2000, 1300)).toBe(false);
    });

    it('tracks dirty settings, preserves focal values on remove, and builds the save payload', () => {
        const saved = {
            login_background_media_id: 17,
            login_background_focal_x: 30,
            login_background_focal_y: 70,
            login_background_zoom: DEFAULT_ZOOM,
        };
        const changed = {
            ...saved,
            login_background_focal_x: 42.5,
            login_background_zoom: 1.6,
        };

        expect(loginBackgroundSettingsAreDirty(saved, saved)).toBe(false);
        expect(loginBackgroundSettingsAreDirty(changed, saved)).toBe(true);
        expect(removeLoginBackgroundImage(changed)).toEqual({
            login_background_media_id: null,
            login_background_focal_x: 42.5,
            login_background_focal_y: 70,
            login_background_zoom: 1.6,
        });
        expect(loginBackgroundUpdatePayload(changed)).toEqual({
            group: 'appearance',
            settings: { appearance: changed },
        });
    });

    it('uses the largest WebP variant as the preview source and builds a width srcset', () => {
        const background = backgroundFromMedia(
            {
                id: 8,
                url: '/media/original.jpg',
                variants: {
                    '640': '/media/640.webp',
                    '1600': '/media/1600.webp',
                },
                alt: null,
                caption: null,
                credit: null,
                width: 2000,
                height: 1300,
                media_type: 'image',
                original_name: 'login.jpg',
                file_size: 1200,
            },
            25,
            80,
        );

        expect(background.url).toBe('/media/1600.webp');
        expect(background.srcset).toBe(
            '/media/640.webp 640w, /media/1600.webp 1600w',
        );
        expect(background).toMatchObject({
            focalX: 25,
            focalY: 80,
            zoom: 1,
            isDefault: false,
        });
    });
});
