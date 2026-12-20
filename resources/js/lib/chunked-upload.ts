import type { TranslationKey } from '@/i18n';
import { csrfToken } from '@/lib/csrf';
import {
    adaptiveChunkSize,
    planUploadChunks,
    retryAfterDelay,
    validateImageDimensions,
    validateMediaUploadFile,
    type MediaUploadLimits,
} from '@/lib/upload-rules';
import type { UploadableMediaType } from '@/lib/media-validation';
import {
    complete,
    chunk,
    destroy,
    init,
    show,
} from '@/routes/admin/media/uploads';
import { store as mediaStore } from '@/routes/admin/media';

export type UploadedMedia = {
    id: number;
    url: string;
    variants: Record<string, string>;
    alt: string | null;
    caption: string | null;
    credit: string | null;
    width: number | null;
    height: number | null;
    media_type: UploadableMediaType;
    original_name: string;
};

type Translate = (
    key: TranslationKey,
    params?: Record<string, string | number>,
) => string;

type UploadProgress = {
    percent: number;
    bytesPerSecond: number;
};

type UploadOptions = {
    file: File;
    type: UploadableMediaType;
    limits: MediaUploadLimits;
    translate: Translate;
    signal?: AbortSignal;
    resumeId?: string;
    onProgress?: (progress: UploadProgress) => void;
    onSession?: (id: string | null) => void;
};

type UploadResponse = Record<string, unknown>;

export class MediaUploadError extends Error {
    constructor(
        message: string,
        readonly status: number | null = null,
        readonly retryAfter: string | null = null,
    ) {
        super(message);
        this.name = 'MediaUploadError';
    }
}

function isRecord(value: unknown): value is UploadResponse {
    return typeof value === 'object' && value !== null;
}

function readErrorMessage(value: unknown): string | null {
    if (!isRecord(value)) {
        return null;
    }

    if (isRecord(value.errors)) {
        const messages = Object.values(value.errors).flatMap((entry) =>
            typeof entry === 'string'
                ? [entry]
                : Array.isArray(entry)
                  ? entry.filter(
                        (message): message is string =>
                            typeof message === 'string',
                    )
                  : [],
        );

        if (messages.length > 0) {
            return messages.join(' ');
        }
    }

    return typeof value.message === 'string' ? value.message : null;
}

async function parseResponse(
    response: Response,
    translate: Translate,
): Promise<unknown> {
    const text = await response.text();
    let payload: unknown = null;

    if (text !== '') {
        try {
            payload = JSON.parse(text) as unknown;
        } catch {
            payload = null;
        }
    }

    if (!response.ok) {
        throw new MediaUploadError(
            readErrorMessage(payload) ??
                translate('media.upload.error.request'),
            response.status,
        );
    }

    if (payload === null) {
        throw new MediaUploadError(
            translate('media.upload.error.invalidResponse'),
        );
    }

    return payload;
}

async function refreshCsrf(translate: Translate): Promise<void> {
    const response = await fetch(window.location.href, {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'text/html' },
    });

    if (!response.ok) {
        throw new MediaUploadError(translate('media.upload.error.csrf'));
    }
}

async function request(
    url: string,
    initOptions: RequestInit,
    translate: Translate,
): Promise<unknown> {
    const send = () => {
        const token = csrfToken();
        const headers = new Headers(initOptions.headers);
        headers.set('Accept', 'application/json');

        if (token) {
            headers.set('X-XSRF-TOKEN', token);
        }

        return fetch(url, {
            ...initOptions,
            headers,
            credentials: 'same-origin',
        });
    };

    let response = await send();

    if (response.status === 419) {
        await refreshCsrf(translate);
        response = await send();
    }

    return parseResponse(response, translate);
}

function asObject(value: unknown, translate: Translate): UploadResponse {
    if (!isRecord(value)) {
        throw new MediaUploadError(
            translate('media.upload.error.invalidResponse'),
        );
    }

    return value;
}

function parseUploadedMedia(
    value: unknown,
    translate: Translate,
): UploadedMedia {
    const data = asObject(value, translate);
    const variants = data.variants;

    if (
        typeof data.id !== 'number' ||
        typeof data.url !== 'string' ||
        !isRecord(variants) ||
        (data.media_type !== 'image' && data.media_type !== 'video') ||
        typeof data.original_name !== 'string' ||
        (data.alt !== null && typeof data.alt !== 'string') ||
        (data.caption !== null && typeof data.caption !== 'string') ||
        (data.credit !== null && typeof data.credit !== 'string') ||
        (data.width !== null && typeof data.width !== 'number') ||
        (data.height !== null && typeof data.height !== 'number')
    ) {
        throw new MediaUploadError(
            translate('media.upload.error.invalidResponse'),
        );
    }

    const parsedVariants: Record<string, string> = {};

    for (const [key, variantUrl] of Object.entries(variants)) {
        if (typeof variantUrl !== 'string') {
            throw new MediaUploadError(
                translate('media.upload.error.invalidResponse'),
            );
        }

        parsedVariants[key] = variantUrl;
    }

    return {
        id: data.id,
        url: data.url,
        variants: parsedVariants,
        alt: data.alt,
        caption: data.caption,
        credit: data.credit,
        width: data.width,
        height: data.height,
        media_type: data.media_type,
        original_name: data.original_name,
    };
}

function parseSession(
    value: unknown,
    translate: Translate,
): {
    id: string;
    chunkSize: number;
    totalChunks: number;
} {
    const data = asObject(value, translate);

    if (
        typeof data.upload_id !== 'string' ||
        typeof data.chunk_size !== 'number' ||
        typeof data.total_chunks !== 'number'
    ) {
        throw new MediaUploadError(
            translate('media.upload.error.invalidResponse'),
        );
    }

    return {
        id: data.upload_id,
        chunkSize: data.chunk_size,
        totalChunks: data.total_chunks,
    };
}

function parseStatus(
    value: unknown,
    translate: Translate,
): {
    status: string;
    received: number[];
    chunkSize: number;
    totalChunks: number;
    declaredSize: number;
    data: UploadedMedia | null;
} {
    const data = asObject(value, translate);

    if (
        typeof data.status !== 'string' ||
        !Array.isArray(data.received) ||
        !data.received.every((index) => typeof index === 'number') ||
        typeof data.chunk_size !== 'number' ||
        typeof data.total_chunks !== 'number' ||
        typeof data.declared_size !== 'number'
    ) {
        throw new MediaUploadError(
            translate('media.upload.error.invalidResponse'),
        );
    }

    return {
        status: data.status,
        received: data.received,
        chunkSize: data.chunk_size,
        totalChunks: data.total_chunks,
        declaredSize: data.declared_size,
        data:
            data.data === null
                ? null
                : parseUploadedMedia(data.data, translate),
    };
}

function abortError(): DOMException {
    return new DOMException('The upload was cancelled.', 'AbortError');
}

function throwIfAborted(signal?: AbortSignal): void {
    if (signal?.aborted) {
        throw abortError();
    }
}

function wait(milliseconds: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        const timeout = window.setTimeout(resolve, milliseconds);
        signal?.addEventListener(
            'abort',
            () => {
                window.clearTimeout(timeout);
                reject(abortError());
            },
            { once: true },
        );
    });
}

function sendChunk(
    uploadId: string,
    index: number,
    blob: Blob,
    translate: Translate,
    signal: AbortSignal | undefined,
    onProgress: (loaded: number) => void,
): Promise<void> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        let retriedCsrf = false;

        const send = async () => {
            if (signal?.aborted) {
                reject(abortError());
                return;
            }

            const token = csrfToken();
            xhr.open('PUT', chunk.url({ upload: uploadId, index }));
            xhr.withCredentials = true;
            xhr.timeout = 120_000;
            xhr.setRequestHeader('Accept', 'application/json');
            xhr.setRequestHeader('Content-Type', 'application/octet-stream');
            if (token) {
                xhr.setRequestHeader('X-XSRF-TOKEN', token);
            }
            xhr.upload.onprogress = (event) => {
                if (event.lengthComputable) {
                    onProgress(event.loaded);
                }
            };
            xhr.onerror = () =>
                reject(
                    new MediaUploadError(
                        translate('media.upload.error.network'),
                    ),
                );
            xhr.ontimeout = () =>
                reject(
                    new MediaUploadError(
                        translate('media.upload.error.network'),
                    ),
                );
            xhr.onabort = () => reject(abortError());
            xhr.onload = async () => {
                if (xhr.status === 419 && !retriedCsrf) {
                    retriedCsrf = true;
                    try {
                        await refreshCsrf(translate);
                        void send();
                    } catch (cause) {
                        reject(cause);
                    }
                    return;
                }

                if (xhr.status < 200 || xhr.status >= 300) {
                    let payload: unknown = null;
                    try {
                        payload = JSON.parse(xhr.responseText) as unknown;
                    } catch {
                        payload = null;
                    }
                    reject(
                        new MediaUploadError(
                            readErrorMessage(payload) ??
                                translate('media.upload.error.request'),
                            xhr.status,
                            xhr.status === 429
                                ? xhr.getResponseHeader('Retry-After')
                                : null,
                        ),
                    );
                    return;
                }

                onProgress(blob.size);
                resolve();
            };
            xhr.send(blob);
        };

        signal?.addEventListener('abort', () => xhr.abort(), { once: true });
        void send();
    });
}

async function uploadSmallFile(
    file: File,
    type: UploadableMediaType,
    translate: Translate,
    signal?: AbortSignal,
    onProgress?: (progress: UploadProgress) => void,
): Promise<UploadedMedia> {
    const body = new FormData();
    body.append('type', type);
    body.append('files[0]', file);

    const startedAt = Date.now();
    const response = await new Promise<unknown>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        let retriedCsrf = false;
        const send = async () => {
            if (signal?.aborted) {
                reject(abortError());
                return;
            }

            xhr.open('POST', mediaStore.url());
            xhr.withCredentials = true;
            xhr.setRequestHeader('Accept', 'application/json');
            const token = csrfToken();
            if (token) {
                xhr.setRequestHeader('X-XSRF-TOKEN', token);
            }
            xhr.upload.onprogress = (event) => {
                if (event.lengthComputable) {
                    const elapsed = Math.max(1, Date.now() - startedAt) / 1000;
                    onProgress?.({
                        percent: Math.min(
                            99,
                            Math.floor((event.loaded / event.total) * 100),
                        ),
                        bytesPerSecond: event.loaded / elapsed,
                    });
                }
            };
            xhr.onerror = () =>
                reject(
                    new MediaUploadError(
                        translate('media.upload.error.network'),
                    ),
                );
            xhr.onabort = () => reject(abortError());
            xhr.onload = async () => {
                if (xhr.status === 419 && !retriedCsrf) {
                    retriedCsrf = true;
                    try {
                        await refreshCsrf(translate);
                        void send();
                    } catch (cause) {
                        reject(cause);
                    }
                    return;
                }

                let payload: unknown = null;
                try {
                    payload = JSON.parse(xhr.responseText) as unknown;
                } catch {
                    payload = null;
                }

                if (xhr.status < 200 || xhr.status >= 300) {
                    reject(
                        new MediaUploadError(
                            readErrorMessage(payload) ??
                                translate('media.upload.error.request'),
                            xhr.status,
                        ),
                    );
                    return;
                }

                if (payload === null) {
                    reject(
                        new MediaUploadError(
                            translate('media.upload.error.invalidResponse'),
                        ),
                    );
                    return;
                }

                resolve(payload);
            };
            xhr.send(body);
        };

        signal?.addEventListener('abort', () => xhr.abort(), { once: true });
        void send();
    });
    const data = asObject(response, translate);

    if (!Array.isArray(data.data) || data.data.length !== 1) {
        throw new MediaUploadError(
            translate('media.upload.error.invalidResponse'),
        );
    }

    return parseUploadedMedia(data.data[0], translate);
}

async function createSession(
    file: Pick<File, 'name' | 'size' | 'type'>,
    type: UploadableMediaType,
    chunkBytes: number,
    translate: Translate,
): Promise<ReturnType<typeof parseSession>> {
    const totalChunks = Math.ceil(file.size / chunkBytes);
    const value = await request(
        init.url(),
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type,
                name: file.name,
                size: file.size,
                mime: file.type,
                chunk_size: chunkBytes,
                total_chunks: totalChunks,
            }),
        },
        translate,
    );

    return parseSession(value, translate);
}

async function uploadChunks(
    file: File,
    uploadId: string,
    chunkBytes: number,
    received: Set<number>,
    translate: Translate,
    signal: AbortSignal | undefined,
    onProgress: (bytes: number) => void,
): Promise<void> {
    const chunks = planUploadChunks(file.size, chunkBytes);
    const queue = chunks.filter(({ index }) => !received.has(index));
    const inFlight = new Map<number, number>();
    let cursor = 0;
    let failure: unknown;
    const reportProgress = () => {
        const total =
            [...received].reduce((sum, index) => {
                const part = chunks[index];
                return sum + (part?.size ?? 0);
            }, 0) +
            [...inFlight.values()].reduce((sum, bytes) => sum + bytes, 0);
        onProgress(total);
    };

    const worker = async () => {
        while (failure === undefined) {
            throwIfAborted(signal);
            const position = cursor++;
            const part = queue[position];

            if (!part) {
                return;
            }

            let lastFailure: unknown;

            for (let attempt = 0; attempt < 7; attempt++) {
                try {
                    inFlight.set(part.index, 0);
                    await sendChunk(
                        uploadId,
                        part.index,
                        file.slice(part.start, part.end),
                        translate,
                        signal,
                        (loaded) => {
                            inFlight.set(part.index, loaded);
                            reportProgress();
                        },
                    );
                    inFlight.delete(part.index);
                    received.add(part.index);
                    reportProgress();
                    lastFailure = undefined;
                    break;
                } catch (cause) {
                    inFlight.delete(part.index);
                    reportProgress();
                    if (
                        cause instanceof DOMException &&
                        cause.name === 'AbortError'
                    ) {
                        throw cause;
                    }
                    lastFailure = cause;
                    if (
                        cause instanceof MediaUploadError &&
                        cause.status !== null &&
                        cause.status < 500 &&
                        cause.status !== 408 &&
                        cause.status !== 429
                    ) {
                        break;
                    }
                    const maxAttempts =
                        cause instanceof MediaUploadError &&
                        cause.status === 429
                            ? 7
                            : 4;
                    if (attempt + 1 < maxAttempts) {
                        await wait(
                            retryAfterDelay(
                                attempt,
                                cause instanceof MediaUploadError
                                    ? cause.status
                                    : null,
                                cause instanceof MediaUploadError
                                    ? cause.retryAfter
                                    : null,
                            ),
                            signal,
                        );
                    }
                }
            }

            if (lastFailure !== undefined) {
                failure = lastFailure;
                return;
            }
        }
    };

    await Promise.all(
        Array.from({ length: Math.min(3, queue.length) }, () => worker()),
    );

    if (failure !== undefined) {
        throw failure;
    }
}

export async function uploadMediaFile(
    options: UploadOptions,
): Promise<UploadedMedia> {
    const {
        file,
        type,
        limits,
        translate,
        signal,
        resumeId,
        onProgress,
        onSession,
    } = options;
    const validation = validateMediaUploadFile(file, type, limits);

    if (!validation.valid) {
        const message =
            validation.reason === 'size'
                ? translate('media.upload.error.tooLarge', {
                      limit: validation.limitMb ?? 0,
                  })
                : validation.reason === 'empty'
                  ? translate('media.upload.error.empty')
                  : translate('media.error.invalidFileType');
        throw new MediaUploadError(message);
    }

    if (type === 'image') {
        const dimensions = await validateImageDimensions(
            file,
            limits.maxImagePixels,
        );
        if (!dimensions.valid) {
            throw new MediaUploadError(
                dimensions.reason === 'pixels'
                    ? translate('media.upload.error.tooManyPixels')
                    : translate('media.upload.error.invalidImage'),
            );
        }
    }

    throwIfAborted(signal);
    const smallUploadLimit = Math.min(
        limits.chunkBytes,
        limits.maxChunkBytes,
        limits.singleRequestMaxBytes,
    );
    const startedAt = Date.now();

    if (!limits.chunkingEnabled || file.size <= smallUploadLimit) {
        const uploaded = await uploadSmallFile(
            file,
            type,
            translate,
            signal,
            onProgress,
        );
        onProgress?.({
            percent: 100,
            bytesPerSecond:
                file.size / (Math.max(1, Date.now() - startedAt) / 1000),
        });
        return uploaded;
    }

    let chunkBytes = Math.max(
        limits.minChunkBytes,
        Math.min(limits.chunkBytes, limits.maxChunkBytes),
    );
    let existingUploadId = resumeId ?? null;

    while (true) {
        throwIfAborted(signal);
        let uploadId: string;
        let received = new Set<number>();
        let totalChunks: number;

        if (existingUploadId) {
            let status: ReturnType<typeof parseStatus>;
            try {
                status = parseStatus(
                    await request(
                        show.url(existingUploadId),
                        { method: 'GET', signal },
                        translate,
                    ),
                    translate,
                );
            } catch (cause) {
                if (
                    cause instanceof MediaUploadError &&
                    (cause.status === 404 || cause.status === 422)
                ) {
                    existingUploadId = null;
                    onSession?.(null);
                    continue;
                }

                throw cause;
            }

            if (status.status === 'completed' && status.data) {
                onSession?.(null);
                return status.data;
            }

            if (
                status.status !== 'pending' ||
                status.declaredSize !== file.size ||
                status.chunkSize < limits.minChunkBytes
            ) {
                onSession?.(null);
                throw new MediaUploadError(
                    translate('media.upload.error.resumeUnavailable'),
                );
            }

            uploadId = existingUploadId;
            chunkBytes = status.chunkSize;
            totalChunks = status.totalChunks;
            received = new Set(status.received);
            const receivedBytes = [...received].reduce((sum, index) => {
                const start = index * chunkBytes;
                return (
                    sum + Math.max(0, Math.min(chunkBytes, file.size - start))
                );
            }, 0);
            const elapsed = Math.max(1, Date.now() - startedAt) / 1000;
            onProgress?.({
                percent: Math.floor((receivedBytes / file.size) * 100),
                bytesPerSecond: receivedBytes / elapsed,
            });
        } else {
            const session = await createSession(
                file,
                type,
                chunkBytes,
                translate,
            );
            uploadId = session.id;
            totalChunks = session.totalChunks;
            onSession?.(uploadId);
        }

        if (totalChunks > limits.maxChunks) {
            throw new MediaUploadError(
                translate('media.upload.error.tooManyChunks'),
            );
        }

        try {
            throwIfAborted(signal);
            await uploadChunks(
                file,
                uploadId,
                chunkBytes,
                received,
                translate,
                signal,
                (bytes) => {
                    const elapsed = Math.max(1, Date.now() - startedAt) / 1000;
                    onProgress?.({
                        percent: Math.min(
                            99,
                            Math.floor((bytes / file.size) * 100),
                        ),
                        bytesPerSecond: bytes / elapsed,
                    });
                },
            );
            throwIfAborted(signal);
            const result = asObject(
                await request(
                    complete.url(uploadId),
                    { method: 'POST', signal },
                    translate,
                ),
                translate,
            );
            onSession?.(null);
            onProgress?.({
                percent: 100,
                bytesPerSecond:
                    file.size / (Math.max(1, Date.now() - startedAt) / 1000),
            });
            return parseUploadedMedia(result.data, translate);
        } catch (cause) {
            if (cause instanceof DOMException && cause.name === 'AbortError') {
                await request(
                    destroy.url(uploadId),
                    { method: 'DELETE' },
                    translate,
                );
                onSession?.(null);
                throw cause;
            }

            const canReduce =
                cause instanceof MediaUploadError && cause.status === 413;
            const nextChunkBytes = canReduce
                ? adaptiveChunkSize(chunkBytes, limits.minChunkBytes)
                : null;

            if (nextChunkBytes === null) {
                throw cause;
            }

            await request(
                destroy.url(uploadId),
                { method: 'DELETE' },
                translate,
            );
            existingUploadId = null;
            chunkBytes = nextChunkBytes;
            onSession?.(null);
        }
    }
}

export async function runUploadSelfTest(
    limits: MediaUploadLimits,
    translate: Translate,
): Promise<void> {
    const chunkBytes = limits.minChunkBytes;
    const fileSize = chunkBytes * 2;
    const session = await createSession(
        { name: 'upload-self-test.jpg', size: fileSize, type: 'image/jpeg' },
        'image',
        chunkBytes,
        translate,
    );

    try {
        const testBytes = new Uint8Array(chunkBytes);
        for (let index = 0; index < session.totalChunks; index++) {
            const expectedSize =
                index === session.totalChunks - 1
                    ? fileSize - chunkBytes * index
                    : chunkBytes;
            await request(
                chunk.url({ upload: session.id, index }),
                {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/octet-stream' },
                    body: testBytes.slice(0, expectedSize),
                },
                translate,
            );
        }

        const status = parseStatus(
            await request(show.url(session.id), { method: 'GET' }, translate),
            translate,
        );

        if (status.status !== 'pending' || status.received.length !== 2) {
            throw new MediaUploadError(
                translate('media.upload.error.selfTestFailed'),
            );
        }
    } finally {
        await request(destroy.url(session.id), { method: 'DELETE' }, translate);
    }
}
