<?php

namespace Database\Factories;

use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Readers\Models\Reader;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Comment>
 */
class CommentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'article_id' => Article::factory(),
            'guest_name' => fake()->name(),
            'guest_email' => fake()->safeEmail(),
            'body' => fake()->paragraph(),
            'status' => CommentStatus::Pending->value,
        ];
    }

    public function fromReader(Reader $reader): static
    {
        return $this->state(fn (): array => [
            'reader_id' => $reader->getKey(),
            'guest_name' => null,
            'guest_email' => null,
        ]);
    }
}
