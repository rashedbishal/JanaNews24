import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { uploadMediaFile } from '@/lib/chunked-upload';
import type { MediaUploadLimits } from '@/lib/upload-rules';

vi.mock('@/lib/csrf', () => ({
    csrfToken: () => 'test-token',
}));

type FakeResponse = {
    ok: boolean;
    status: number;
    text: () => Promise<string>;
};

class FakeXMLHttpRequest {
    static statusesByInstance: number[][] = [];

    static instances: FakeXMLHttpRequest[] = [];

    status = 0;

    responseText = '';

    timeout = 0;

    withCredentials = false;

    upload: { onprogress: ((event: ProgressEvent) => void) | null } = {
        onprogress: null,
    };

    onload: (() => void) | null = null;

    onerror: (() => void) | null = null;

    ontimeout: (() => void) | null = null;

    onabort: (() => void) | null = null;

    private sendCount = 0;

    constructor() {
        FakeXMLHttpRequest.instances.push(this);
    }

    open(): void {}

    setRequestHeader(): void {}

    getResponseHeader(): string | null {
        return null;
    }

    abort(): void {}

    send(): void {
        const index = FakeXMLHttpRequest.instances.indexOf(this);
        const status =
            FakeXMLHttpRequest.statusesByInstance[index]?.[this.sendCount] ??
            200;
        this.sendCount++;
        this.status = status;
        this.responseText =
            status === 413
                ? JSON.stringify({ errors: { chunk: ['Too large'] } })
                : JSON.stringify({ received: 1, remaining: 0 });

        queueMicrotask(() => this.onload?.());
    }
}

const limits: MediaUploadLimits = {
    imageMb: 10,
    videoMb: 200,
    imageMimes: ['image/jpeg'],
    videoMimes: ['video/mp4'],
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

function response(body: unknown, status = 200): FakeResponse {
    return {
        ok: status >= 200 && status < 300,
        status,
        text: async () => JSON.stringify(body),
    };
}

function uploadedMedia() {
    return {
        id: 1,
        url: '/storage/media.webp',
        variants: {},
        alt: null,
        caption: null,
        credit: null,
        width: 32,
        height: 32,
        media_type: 'image',
        original_name: 'large.jpg',
    };
}

describe('chunked upload retry behavior', () => {
    beforeEach(() => {
        FakeXMLHttpRequest.statusesByInstance = [];
        FakeXMLHttpRequest.instances = [];
        vi.stubGlobal('window', {
            location: { href: 'http://localhost/admin' },
            setTimeout,
            clearTimeout,
        });
        vi.stubGlobal('XMLHttpRequest', FakeXMLHttpRequest);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('refreshes CSRF exactly once and retries a 419 chunk', async () => {
        const fetchMock = vi.fn(
            async (url: string | URL, init?: RequestInit) => {
                const href = String(url);
                if (init?.method === 'GET') {
                    return response({});
                }
                if (href.includes('/complete')) {
                    return response({ data: uploadedMedia() });
                }
                return response({
                    upload_id: 'upload-419',
                    chunk_size: limits.chunkBytes,
                    total_chunks: 2,
                });
            },
        );
        vi.stubGlobal('fetch', fetchMock);
        FakeXMLHttpRequest.statusesByInstance = [
            [419, 200],
            [419, 200],
        ];

        await uploadMediaFile({
            file: new File(
                [new Uint8Array(limits.chunkBytes * 2)],
                'large.jpg',
                { type: 'image/jpeg' },
            ),
            type: 'image',
            limits,
            translate: (key) => key,
        });

        expect(
            fetchMock.mock.calls.filter(
                ([, init]) => init?.cache === 'no-store',
            ),
        ).toHaveLength(2);
        expect(
            FakeXMLHttpRequest.instances.map((instance) => instance.status),
        ).toEqual([200, 200]);
    });

    it('halves the chunk size after a 413 and restarts', async () => {
        const fetchMock = vi.fn(
            async (url: string | URL, init?: RequestInit) => {
                const href = String(url);
                if (init?.method === 'GET') {
                    return response({});
                }
                if (href.includes('/complete')) {
                    return response({ data: uploadedMedia() });
                }
                return response({
                    upload_id: `upload-${fetchMock.mock.calls.length}`,
                    chunk_size:
                        init?.body && typeof init.body === 'string'
                            ? (JSON.parse(init.body) as { chunk_size: number })
                                  .chunk_size
                            : limits.chunkBytes,
                    total_chunks: 2,
                });
            },
        );
        vi.stubGlobal('fetch', fetchMock);
        FakeXMLHttpRequest.statusesByInstance = [
            [413],
            [413],
            [200],
            [200],
            [200],
            [200],
        ];

        await uploadMediaFile({
            file: new File(
                [new Uint8Array(limits.chunkBytes * 2)],
                'large.jpg',
                { type: 'image/jpeg' },
            ),
            type: 'image',
            limits,
            translate: (key) => key,
        });

        const initBodies = fetchMock.mock.calls
            .map(([, init]) => init?.body)
            .filter((body): body is string => typeof body === 'string')
            .map((body) => JSON.parse(body) as { chunk_size: number });

        expect(initBodies.map((body) => body.chunk_size)).toContain(
            limits.chunkBytes / 2,
        );
    });
});
