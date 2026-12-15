<?php

use App\Domains\Media\Models\Media;

it('lists every generated size so the browser can pick the smallest suitable file', function (): void {
    $media = Media::factory()->create([
        'width' => 1600,
        'height' => 900,
        'variants' => [
            '320' => 'photos/a-320.webp',
            '640' => 'photos/a-640.webp',
            '1024' => 'photos/a-1024.webp',
        ],
    ]);

    $image = $media->responsiveImage(640);

    expect($image['url'])->toBe($media->variantUrl(640))
        ->and($image['srcset'])->toContain($media->variantUrl(320).' 320w')
        ->and($image['srcset'])->toContain($media->variantUrl(1024).' 1024w')
        ->and($image['srcset'])->not->toContain('1600w')
        ->and($image['width'])->toBe(1600)
        ->and($image['height'])->toBe(900);
});

it('falls back to the original picture when no sizes were generated', function (): void {
    $media = Media::factory()->create(['variants' => null]);

    $image = $media->responsiveImage(640);

    expect($image['url'])->toBe($media->url)->and($image['srcset'])->toBeNull();
});
