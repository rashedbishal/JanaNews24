import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
    adaptiveChunkSize,
    planUploadChunks,
    retryAfterDelay,
    validateMediaUploadFile,
    type MediaUploadLimits,
} from '@/lib/upload-rules';

const auditEnabled = process.env.RUN_AUDIT_TESTS === '1';

const limits: MediaUploadLimits = {
    imageMb: 10,
    videoMb: 200,
    imageMimes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    videoMimes: ['video/mp4', 'video/webm'],
    chunkBytes: 524288,
    chunkingEnabled: true,
    minChunkBytes: 131072,
    maxChunkBytes: 1048576,
    maxImagePixels: 12000000,
    absoluteMaxImageMb: 100,
    absoluteMaxVideoMb: 2048,
    maxChunks: 20000,
    singleRequestMaxBytes: 2097152,
};

describe.skipIf(!auditEnabled)('57C gated media CRUD frontend audit', () => {
    it('rejects wrong MIME, zero-size and over-limit files before upload', () => {
        expect(
            validateMediaUploadFile(
                { name: 'payload.mov', size: 100, type: 'video/quicktime' },
                'video',
                limits,
            ).valid,
        ).toBe(false);
        expect(
            validateMediaUploadFile(
                { name: 'empty.jpg', size: 0, type: 'image/jpeg' },
                'image',
                limits,
            ),
        ).toEqual({ valid: false, reason: 'empty' });
        expect(
            validateMediaUploadFile(
                {
                    name: 'large.mp4',
                    size: 201 * 1024 * 1024,
                    type: 'video/mp4',
                },
                'video',
                limits,
            ),
        ).toEqual({ valid: false, reason: 'size', limitMb: 200 });
    });

    it('plans exact chunk sizes and adaptive retry sizes safely', () => {
        expect(
            planUploadChunks(1048576 + 17, 524288).map((chunk) => chunk.size),
        ).toEqual([524288, 524288, 17]);
        expect(adaptiveChunkSize(131072, 131072)).toBeNull();
        expect(adaptiveChunkSize(524288, 131072)).toBe(262144);
        expect(retryAfterDelay(0, 429, '1')).toBe(1000);
        expect(retryAfterDelay(0, 500, null)).toBe(500);
    });

    it('does not render direct storage paths in media UI serializers', () => {
        const source = [
            readFileSync(
                'resources/js/components/admin/media-picker.tsx',
                'utf8',
            ),
            readFileSync(
                'resources/js/components/admin/media-image.tsx',
                'utf8',
            ),
            readFileSync('resources/js/pages/admin/media/index.tsx', 'utf8'),
        ].join('\n');

        expect(source).not.toContain('storage_path');
        expect(source).not.toContain('storage/app');
    });

    it('uses the existing image and video picker modes', () => {
        const picker = readFileSync(
            'resources/js/components/admin/media-picker.tsx',
            'utf8',
        );

        expect(picker).toContain("'image'");
        expect(picker).toContain("'video'");
    });
});
