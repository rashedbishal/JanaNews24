import {
    areMediaUploadFilesValid,
    type UploadableMediaType,
} from '@/lib/media-validation';

export type MediaUploadLimits = {
    imageMb: number;
    videoMb: number;
    imageMimes: string[];
    videoMimes: string[];
    chunkBytes: number;
    chunkingEnabled: boolean;
    minChunkBytes: number;
    maxChunkBytes: number;
    maxImagePixels: number;
    absoluteMaxImageMb: number;
    absoluteMaxVideoMb: number;
    maxChunks: number;
    singleRequestMaxBytes: number;
};

export type UploadableFile = Pick<File, 'name' | 'size' | 'type'>;

export type UploadValidation =
    | { valid: true }
    | {
          valid: false;
          reason: 'type' | 'size' | 'image' | 'pixels' | 'empty';
          limitMb?: number;
      };

export function maximumUploadBytes(
    type: UploadableMediaType,
    limits: MediaUploadLimits,
): number {
    return (type === 'image' ? limits.imageMb : limits.videoMb) * 1024 * 1024;
}

export function adaptiveChunkSize(
    currentBytes: number,
    minimumBytes: number,
): number | null {
    const next = Math.floor(currentBytes / 2);

    return next >= minimumBytes ? next : null;
}

export function retryAfterDelay(
    attempt: number,
    status: number | null,
    retryAfter: string | null,
    now = Date.now(),
): number {
    if (status === 429 && retryAfter !== null) {
        const seconds = Number(retryAfter);
        if (Number.isFinite(seconds) && seconds >= 0) {
            return Math.min(120_000, seconds * 1000);
        }

        const date = Date.parse(retryAfter);
        if (Number.isFinite(date)) {
            return Math.min(120_000, Math.max(0, date - now));
        }
    }

    return Math.min(30_000, 500 * 2 ** Math.max(0, attempt));
}

export function planUploadChunks(
    fileSize: number,
    chunkBytes: number,
): Array<{ index: number; start: number; end: number; size: number }> {
    if (
        !Number.isSafeInteger(fileSize) ||
        fileSize < 1 ||
        !Number.isSafeInteger(chunkBytes) ||
        chunkBytes < 1
    ) {
        throw new RangeError('File and chunk sizes must be positive integers.');
    }

    const chunks: Array<{
        index: number;
        start: number;
        end: number;
        size: number;
    }> = [];

    for (
        let start = 0, index = 0;
        start < fileSize;
        start += chunkBytes, index++
    ) {
        const end = Math.min(fileSize, start + chunkBytes);
        chunks.push({ index, start, end, size: end - start });
    }

    return chunks;
}

export function validateMediaUploadFile(
    file: UploadableFile,
    type: UploadableMediaType,
    limits: MediaUploadLimits,
): UploadValidation {
    if (file.size < 1) {
        return { valid: false, reason: 'empty' };
    }

    if (!areMediaUploadFilesValid([file], type)) {
        return { valid: false, reason: 'type' };
    }

    const allowedMimes =
        type === 'image' ? limits.imageMimes : limits.videoMimes;
    if (!allowedMimes.includes(file.type.toLowerCase())) {
        return { valid: false, reason: 'type' };
    }

    const maximumBytes = maximumUploadBytes(type, limits);

    if (file.size > maximumBytes) {
        return {
            valid: false,
            reason: 'size',
            limitMb: type === 'image' ? limits.imageMb : limits.videoMb,
        };
    }

    return { valid: true };
}

export async function validateImageDimensions(
    file: File,
    maximumPixels: number,
): Promise<UploadValidation> {
    if (typeof createImageBitmap !== 'function') {
        return { valid: true };
    }

    let bitmap: ImageBitmap;

    try {
        bitmap = await createImageBitmap(file);
    } catch {
        return { valid: false, reason: 'image' };
    }

    try {
        return bitmap.width * bitmap.height > maximumPixels
            ? { valid: false, reason: 'pixels' }
            : { valid: true };
    } finally {
        bitmap.close();
    }
}
