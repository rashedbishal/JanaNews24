<?php

use App\Domains\Media\Models\Media;

it('returns no variant URLs when variants are null', function (): void {
    $media = new class extends Media
    {
        public function urlForPath(string $path): string
        {
            return 'https://cdn.example.test/'.$path;
        }
    };
    $media->variants = null;

    expect($media->variantUrls())->toBe([]);
});

it('returns no variant URLs when variants are empty', function (): void {
    $media = new class extends Media
    {
        public function urlForPath(string $path): string
        {
            return 'https://cdn.example.test/'.$path;
        }
    };
    $media->variants = [];

    expect($media->variantUrls())->toBe([]);
});

it('converts valid variant paths to URLs and skips invalid entries', function (): void {
    $media = new class extends Media
    {
        public function urlForPath(string $path): string
        {
            return 'https://cdn.example.test/'.$path;
        }
    };
    $media->variants = [
        '320' => '2026/12/image-320.webp',
        '640' => '',
        '1024' => ['not-a-path'],
        '1600' => '2026/12/image-1600.webp',
    ];

    expect($media->variantUrls())->toBe([
        '320' => 'https://cdn.example.test/2026/12/image-320.webp',
        '1600' => 'https://cdn.example.test/2026/12/image-1600.webp',
    ]);
});
