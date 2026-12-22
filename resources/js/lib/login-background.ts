import type { LoginBackground } from '@/types/auth';
import type { MediaPickerItem } from '@/components/admin/media-picker';

export type FocalPoint = { x: number; y: number };
export type LoginBackgroundSettingsValues = {
    login_background_media_id: number | null;
    login_background_focal_x: number;
    login_background_focal_y: number;
    login_background_zoom: number;
};
export type FocalPreset =
    | 'top-left'
    | 'top'
    | 'top-right'
    | 'left'
    | 'center'
    | 'right'
    | 'bottom-left'
    | 'bottom'
    | 'bottom-right';

export const DEFAULT_FOCAL_POINT: FocalPoint = { x: 30, y: 70 };
export const DEFAULT_ZOOM = 1;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;
export const ZOOM_STEP = 0.1;

export const FOCAL_PRESETS: Record<FocalPreset, FocalPoint> = {
    'top-left': { x: 0, y: 0 },
    top: { x: 50, y: 0 },
    'top-right': { x: 100, y: 0 },
    left: { x: 0, y: 50 },
    center: { x: 50, y: 50 },
    right: { x: 100, y: 50 },
    'bottom-left': { x: 0, y: 100 },
    bottom: { x: 50, y: 100 },
    'bottom-right': { x: 100, y: 100 },
};

function clamp(value: number): number {
    return Math.max(0, Math.min(100, Math.round(value * 10) / 10));
}

export function pointerToFocalPoint(
    clientX: number,
    clientY: number,
    rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
    imageWidth = rect.width,
    imageHeight = rect.height,
): FocalPoint {
    const contained = containedImageBounds(
        rect.width,
        rect.height,
        imageWidth,
        imageHeight,
    );

    return {
        x:
            contained.width > 0
                ? clamp(
                      ((clientX - rect.left - contained.left) /
                          contained.width) *
                          100,
                  )
                : 0,
        y:
            contained.height > 0
                ? clamp(
                      ((clientY - rect.top - contained.top) /
                          contained.height) *
                          100,
                  )
                : 0,
    };
}

export function focalPointInContainer(
    point: FocalPoint,
    containerWidth: number,
    containerHeight: number,
    imageWidth: number,
    imageHeight: number,
): FocalPoint {
    const contained = containedImageBounds(
        containerWidth,
        containerHeight,
        imageWidth,
        imageHeight,
    );

    return {
        x: clamp(
            ((contained.left + (contained.width * point.x) / 100) /
                containerWidth) *
                100,
        ),
        y: clamp(
            ((contained.top + (contained.height * point.y) / 100) /
                containerHeight) *
                100,
        ),
    };
}

function containedImageBounds(
    containerWidth: number,
    containerHeight: number,
    imageWidth: number,
    imageHeight: number,
): { left: number; top: number; width: number; height: number } {
    if (
        containerWidth <= 0 ||
        containerHeight <= 0 ||
        imageWidth <= 0 ||
        imageHeight <= 0
    ) {
        return { left: 0, top: 0, width: 0, height: 0 };
    }

    const scale = Math.min(
        containerWidth / imageWidth,
        containerHeight / imageHeight,
    );
    const width = imageWidth * scale;
    const height = imageHeight * scale;

    return {
        left: (containerWidth - width) / 2,
        top: (containerHeight - height) / 2,
        width,
        height,
    };
}

export function moveFocalPoint(
    point: FocalPoint,
    key: string,
    largeStep = false,
): FocalPoint {
    const step = largeStep ? 5 : 1;
    const next = { ...point };

    if (key === 'ArrowLeft') {
        next.x -= step;
    } else if (key === 'ArrowRight') {
        next.x += step;
    } else if (key === 'ArrowUp') {
        next.y -= step;
    } else if (key === 'ArrowDown') {
        next.y += step;
    }

    return { x: clamp(next.x), y: clamp(next.y) };
}

export function clampZoom(value: number): number {
    return Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, Math.round(value * 10) / 10),
    );
}

export function getImageSizeWarning(
    width: number | null,
    height: number | null,
): boolean {
    return (
        width === null ||
        height === null ||
        width < 1600 ||
        height < 900 ||
        width < height
    );
}

export function getPreviewScale(
    stageWidth: number,
    availableWidth: number,
): number {
    if (stageWidth <= 0 || availableWidth <= 0) {
        return 0;
    }

    return Math.min(1, availableWidth / stageWidth);
}

export function loginBackgroundSettingsAreDirty(
    current: LoginBackgroundSettingsValues,
    saved: LoginBackgroundSettingsValues,
): boolean {
    return (
        current.login_background_media_id !== saved.login_background_media_id ||
        current.login_background_focal_x !== saved.login_background_focal_x ||
        current.login_background_focal_y !== saved.login_background_focal_y ||
        current.login_background_zoom !== saved.login_background_zoom
    );
}

export function removeLoginBackgroundImage(
    current: LoginBackgroundSettingsValues,
): LoginBackgroundSettingsValues {
    return { ...current, login_background_media_id: null };
}

export function loginBackgroundUpdatePayload(
    appearance: LoginBackgroundSettingsValues,
): {
    group: 'appearance';
    settings: { appearance: LoginBackgroundSettingsValues };
} {
    return { group: 'appearance', settings: { appearance } };
}

export function backgroundFromMedia(
    media: MediaPickerItem,
    focalX: number,
    focalY: number,
    zoom = DEFAULT_ZOOM,
): LoginBackground {
    const srcset = Object.entries(media.variants)
        .filter(([width]) => /^\d+$/.test(width))
        .sort(([left], [right]) => Number(left) - Number(right))
        .map(([width, url]) => `${url} ${width}w`)
        .join(', ');

    return {
        url: media.variants['1600'] ?? media.url,
        srcset: srcset || null,
        width: media.width,
        height: media.height,
        focalX,
        focalY,
        zoom,
        isDefault: false,
    };
}

export function formatFileSize(bytes: number): {
    value: string;
    unit: 'mb' | 'kb';
} {
    if (bytes >= 1024 ** 2) {
        return { value: (bytes / 1024 ** 2).toFixed(1), unit: 'mb' };
    }

    return { value: (bytes / 1024).toFixed(0), unit: 'kb' };
}
