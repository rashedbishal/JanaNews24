import { describe, expect, it } from 'vitest';
import {
    adaptiveChunkSize,
    maximumUploadBytes,
    planUploadChunks,
    retryAfterDelay,
    validateMediaUploadFile,
    type MediaUploadLimits,
} from '@/lib/upload-rules';

const limits: MediaUploadLimits = {
    imageMb: 10,
    videoMb: 200,
    imageMimes: ['image/jpeg'],
    videoMimes: ['video/mp4'],
    chunkBytes: 512 * 1024,
    chunkingEnabled: true,
    minChunkBytes: 128 * 1024,
    maxChunkBytes: 1024 * 1024,
    maxImagePixels: 12_000_000,
    absoluteMaxImageMb: 100,
    absoluteMaxVideoMb: 2048,
    maxChunks: 20_000,
    singleRequestMaxBytes: 2 * 1024 * 1024,
};

describe('media upload rules', () => {
    it('applies the CMS ceiling to video before creating an upload session', () => {
        expect(maximumUploadBytes('video', limits)).toBe(200 * 1024 * 1024);
        expect(
            validateMediaUploadFile(
                { name: 'clip.mp4', type: 'video/mp4', size: 5 * 1024 * 1024 },
                'video',
                limits,
            ),
        ).toEqual({ valid: true });
        expect(
            validateMediaUploadFile(
                {
                    name: 'clip.mp4',
                    type: 'video/mp4',
                    size: 201 * 1024 * 1024,
                },
                'video',
                limits,
            ),
        ).toEqual({ valid: false, reason: 'size', limitMb: 200 });
    });

    it('plans exact chunk boundaries and a final partial part', () => {
        expect(planUploadChunks(10, 4)).toEqual([
            { index: 0, start: 0, end: 4, size: 4 },
            { index: 1, start: 4, end: 8, size: 4 },
            { index: 2, start: 8, end: 10, size: 2 },
        ]);
    });

    it('reduces rejected chunk sizes only while the configured minimum remains valid', () => {
        expect(adaptiveChunkSize(512 * 1024, limits.minChunkBytes)).toBe(
            256 * 1024,
        );
        expect(adaptiveChunkSize(128 * 1024, limits.minChunkBytes)).toBeNull();
    });

    it('uses server-directed retry delays for rate-limited chunks', () => {
        expect(retryAfterDelay(0, 429, '2')).toBe(2000);
        expect(retryAfterDelay(0, 429, null)).toBe(500);
        expect(retryAfterDelay(3, 503, null)).toBe(4000);
    });
});
