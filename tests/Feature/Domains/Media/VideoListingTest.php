<?php

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Models\Category;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        RolePermissionSeeder::class,
        SiteSettingSeeder::class,
    ]);
});

it('lists only public video stories and renders attached self-hosted media safely', function (): void {
    $category = Category::factory()->create([
        'name' => 'ভিডিও সংবাদ',
        'slug' => 'video-news',
    ]);
    $published = Article::factory()->create([
        'category_id' => $category->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $draft = Article::factory()->create([
        'category_id' => $category->getKey(),
        'status' => ArticleStatus::Draft,
    ]);
    $externalVideo = ExternalVideo::query()->create([
        'provider' => 'youtube',
        'provider_video_id' => 'abc_123',
        'original_url' => 'https://www.youtube.com/watch?v=abc_123',
        'embed_url' => 'https://www.youtube-nocookie.com/embed/abc_123',
        'title' => 'প্রতিবেদন',
    ]);
    $localVideo = Media::factory()->create([
        'media_type' => MediaType::Video->value,
        'mime_type' => 'video/mp4',
        'original_name' => 'report.mp4',
    ]);

    foreach ([$published, $draft] as $article) {
        DB::table('article_media')->insert([
            'article_id' => $article->getKey(),
            'external_video_id' => $externalVideo->getKey(),
            'display_order' => 1,
            'created_at' => now(),
        ]);
    }

    DB::table('article_media')->insert([
        'article_id' => $published->getKey(),
        'media_id' => $localVideo->getKey(),
        'display_order' => 2,
        'created_at' => now(),
    ]);

    $this->get(route('public.videos'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/video')
            ->has('articles.data', 1)
            ->where('articles.data.0.id', $published->getKey())
            ->where('articles.data.0.videos.0.kind', 'external')
            ->where('articles.data.0.videos.1.kind', 'self-hosted')
            ->where('articles.data.0.videos.1.mime_type', 'video/mp4'));

    $this->get(route('public.articles.show', [
        'id' => $published->getKey(),
        'slug' => $published->slug,
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/article')
            ->where("video_embeds.{$externalVideo->getKey()}.title", 'প্রতিবেদন')
            ->where('video_files.0.mime_type', 'video/mp4'));
});
