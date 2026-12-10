<?php

namespace Database\Factories;

use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Media>
 */
class MediaFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $fileName = Str::uuid().'.jpg';

        return [
            'original_name' => fake()->word().'.jpg',
            'file_name' => $fileName,
            'disk' => 'media',
            'storage_path' => '2026/12/'.$fileName,
            'mime_type' => 'image/jpeg',
            'file_extension' => 'jpg',
            'file_size' => fake()->numberBetween(1024, 5_000_000),
            'width' => 1200,
            'height' => 800,
            'variants' => null,
            'media_type' => MediaType::Image->value,
            'checksum' => hash('sha256', Str::random(64)),
        ];
    }
}
