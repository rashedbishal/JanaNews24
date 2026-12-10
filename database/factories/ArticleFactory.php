<?php

namespace Database\Factories;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\ChangeType;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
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
            'status' => ArticleStatus::Draft->value,
            'priority' => 0,
            'is_sponsored' => false,
            'is_featured' => false,
            'allow_comments' => true,
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(static function (Article $article): void {
            $revision = ArticleRevision::query()->create([
                'article_id' => $article->getKey(),
                'version_number' => 1,
                'status' => RevisionStatus::Draft->value,
                'change_type' => ChangeType::Initial->value,
                'edited_by' => $article->author_id,
                'title' => $article->title,
                'slug' => $article->slug,
                'subtitle' => $article->subtitle,
                'summary' => $article->summary,
                'body' => $article->body,
                'body_plain_text' => $article->body_plain_text,
                'category_id' => $article->category_id,
                'featured_media_id' => $article->featured_media_id,
                'featured_image_caption' => $article->featured_image_caption,
                'featured_image_credit' => $article->featured_image_credit,
                'meta_title' => $article->meta_title,
                'meta_description' => $article->meta_description,
                'canonical_url' => $article->canonical_url,
                'is_sponsored' => $article->is_sponsored,
                'sponsor_name' => $article->sponsor_name,
            ]);

            $article->forceFill(['current_version_id' => $revision->getKey()])->saveQuietly();
        });
    }
}
