import { useCallback, useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { useT } from '@/i18n';
import {
    MediaUploadError,
    uploadMediaFile,
    type UploadedMedia,
} from '@/lib/chunked-upload';
import type { UploadableMediaType } from '@/lib/media-validation';
import type { MediaUploadLimits } from '@/lib/upload-rules';
import type { PageProps } from '@/types/ui';

type Props = {
    limits: MediaUploadLimits;
    percent: number;
    bytesPerSecond: number;
    uploading: boolean;
    error: string | null;
    upload: (file: File, type: UploadableMediaType) => Promise<UploadedMedia>;
    cancel: () => void;
};

type ResumeRecord = {
    fingerprint: string;
    uploadId: string;
};

function fingerprint(file: File, type: UploadableMediaType): string {
    return JSON.stringify([
        type,
        file.name,
        file.size,
        file.lastModified,
        file.type,
    ]);
}

function resumeKey(userId: number | undefined): string {
    return `jana-media-upload:${userId ?? 'staff'}`;
}

function readResumeRecord(key: string): ResumeRecord | null {
    const raw = sessionStorage.getItem(key);

    if (raw === null) {
        return null;
    }

    try {
        const value: unknown = JSON.parse(raw);
        if (
            typeof value === 'object' &&
            value !== null &&
            'fingerprint' in value &&
            typeof value.fingerprint === 'string' &&
            'uploadId' in value &&
            typeof value.uploadId === 'string'
        ) {
            return { fingerprint: value.fingerprint, uploadId: value.uploadId };
        }
    } catch {
        sessionStorage.removeItem(key);
        return null;
    }

    sessionStorage.removeItem(key);
    return null;
}

export function useMediaUpload(): Props {
    const { t } = useT();
    const page = usePage<PageProps<{ uploadLimits: MediaUploadLimits }>>();
    const limits = page.props.uploadLimits;
    const userId = page.props.auth?.user?.id;
    const [percent, setPercent] = useState(0);
    const [bytesPerSecond, setBytesPerSecond] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const controller = useRef<AbortController | null>(null);

    const upload = useCallback(
        async (file: File, type: UploadableMediaType) => {
            const key = resumeKey(userId);
            const fileFingerprint = fingerprint(file, type);
            const previous = readResumeRecord(key);
            const resumeId =
                previous?.fingerprint === fileFingerprint
                    ? previous.uploadId
                    : undefined;

            if (previous && !resumeId) {
                sessionStorage.removeItem(key);
            }

            const abortController = new AbortController();
            controller.current = abortController;
            setUploading(true);
            setPercent(0);
            setBytesPerSecond(0);
            setError(null);

            try {
                return await uploadMediaFile({
                    file,
                    type,
                    limits,
                    translate: t,
                    signal: abortController.signal,
                    ...(resumeId ? { resumeId } : {}),
                    onProgress: (progress) => {
                        setPercent(progress.percent);
                        setBytesPerSecond(progress.bytesPerSecond);
                    },
                    onSession: (uploadId) => {
                        if (uploadId === null) {
                            sessionStorage.removeItem(key);
                        } else {
                            sessionStorage.setItem(
                                key,
                                JSON.stringify({
                                    fingerprint: fileFingerprint,
                                    uploadId,
                                } satisfies ResumeRecord),
                            );
                        }
                    },
                });
            } catch (cause) {
                if (
                    cause instanceof DOMException &&
                    cause.name === 'AbortError'
                ) {
                    const cancelled = new MediaUploadError(
                        t('media.upload.cancelled'),
                    );
                    setError(cancelled.message);
                    throw cancelled;
                }
                const message =
                    cause instanceof Error
                        ? cause.message
                        : t('media.upload.error.request');
                setError(message);
                throw cause instanceof MediaUploadError
                    ? cause
                    : new MediaUploadError(message);
            } finally {
                if (controller.current === abortController) {
                    controller.current = null;
                }
                setUploading(false);
            }
        },
        [limits, t, userId],
    );

    const cancel = useCallback(() => controller.current?.abort(), []);

    return {
        limits,
        percent,
        bytesPerSecond,
        uploading,
        error,
        upload,
        cancel,
    };
}
