import { describe, expect, it } from 'vitest';
import {
    areMediaUploadFilesValid,
    isValidMediaId,
    mediaUploadAccept,
} from '../media-validation';

describe('media validation', () => {
    it('matches image and video MIME types to their filename extensions', () => {
        expect(
            areMediaUploadFilesValid(
                [{ name: 'photo.jpeg', size: 20, type: 'image/jpeg' }],
                'image',
            ),
        ).toBe(true);
        expect(
            areMediaUploadFilesValid(
                [{ name: 'clip.mp4', size: 20, type: 'video/mp4' }],
                'video',
            ),
        ).toBe(true);
        expect(
            areMediaUploadFilesValid(
                [{ name: 'report.pdf', size: 20, type: 'application/pdf' }],
                'image',
            ),
        ).toBe(false);
        expect(
            areMediaUploadFilesValid(
                [{ name: 'clip.jpg', size: 20, type: 'video/mp4' }],
                'video',
            ),
        ).toBe(false);
        expect(
            areMediaUploadFilesValid(
                [{ name: 'empty.png', size: 0, type: 'image/png' }],
                'image',
            ),
        ).toBe(false);
    });

    it('provides matching file-input accept filters', () => {
        expect(mediaUploadAccept('image')).not.toContain('application/pdf');
        expect(mediaUploadAccept('video')).toBe('video/mp4,video/webm');
    });

    it('accepts only positive safe integer media IDs', () => {
        expect(isValidMediaId(12)).toBe(true);
        expect(isValidMediaId(0)).toBe(false);
        expect(isValidMediaId(1.5)).toBe(false);
        expect(isValidMediaId(Number.MAX_SAFE_INTEGER + 1)).toBe(false);
        expect(isValidMediaId('12')).toBe(false);
    });
});
