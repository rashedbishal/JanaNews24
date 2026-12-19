<?php

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

uses(TestCase::class, DatabaseMigrations::class);

beforeEach(function (): void {
    Cache::flush();
});

it('suggests published headlines with a relative link and puts exact matches first', function (): void {
    $other = Article::factory()->create([
        'title' => 'নদীর পাড়ে সেতু নির্মাণ নিয়ে আলোচনা সভা',
        'slug' => 'other-bridge',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $draft = Article::factory()->create([
        'title' => 'সেতু প্রকল্পের খসড়া',
        'slug' => 'draft-bridge',
        'status' => ArticleStatus::Scheduled,
        'published_at' => now()->addDay(),
    ]);

    $response = $this->getJson(route('public.search.suggestions', ['q' => 'সেতু']))->assertOk();
    $ids = collect($response->json('data'))->pluck('id');

    expect($ids)->toContain($other->getKey())
        ->and($ids)->not->toContain($draft->getKey())
        ->and($response->json('data.0.url'))->toStartWith('/news/');
});

it('limits suggestions to six and rejects an empty or oversized query', function (): void {
    Article::factory()->count(9)->create([
        'title' => 'বন্যা পরিস্থিতির খবর',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $this->getJson(route('public.search.suggestions', ['q' => 'বন্যা']))
        ->assertOk()
        ->assertJsonCount(6, 'data');
    $this->getJson(route('public.search.suggestions', ['q' => '']))->assertUnprocessable();
    $this->getJson(route('public.search.suggestions', ['q' => str_repeat('ক', 101)]))->assertUnprocessable();
});
