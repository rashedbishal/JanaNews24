<?php

namespace Database\Factories;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Article>
 */
class ArticleFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = fake()->sentence(8);

        return [
            'author_id' => User::factory(),
            'category_id' => Category::factory(),
            'title' => $title,
            'slug' => Str::slug($title),
            'summary' => fake()->paragraph(),
            'body' => ['type' => 'doc', 'content' => []],
            'body_plain_text' => fake()->paragraphs(3, true),
            'status' => ArticleStatus::Archived->value,
            'priority' => 0,
            'is_sponsored' => false,
            'is_featured' => false,
            'allow_comments' => true,
        ];
    }
}
