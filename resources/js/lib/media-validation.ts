export type UploadableMediaType = 'image' | 'video';

type UploadFile = Pick<File, 'name' | 'size' | 'type'>;

const fileRules: Record<
    UploadableMediaType,
    Record<string, readonly string[]>
> = {
    image: {
        'image/jpeg': ['jpg', 'jpeg'],
        'image/png': ['png'],
        'image/webp': ['webp'],
        'image/gif': ['gif'],
    },
    video: {
        'video/mp4': ['mp4'],
        'video/webm': ['webm'],
    },
};

export function mediaUploadAccept(type: UploadableMediaType): string {
    return Object.keys(fileRules[type]).join(',');
}

export function areMediaUploadFilesValid(
    files: readonly UploadFile[],
    type: UploadableMediaType,
): boolean {
    return (
        files.length > 0 &&
        files.length <= 20 &&
        files.every((file) => {
            const extension = file.name.split('.').pop()?.toLowerCase();
            const extensions = fileRules[type][file.type.toLowerCase()];

            return (
                file.size > 0 &&
                extension !== undefined &&
                extensions?.includes(extension) === true
            );
        })
    );
}

export function isValidMediaId(value: unknown): value is number {
    return (
        typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    );
}
