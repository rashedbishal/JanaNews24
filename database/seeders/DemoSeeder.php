<?php

namespace Database\Seeders;

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Database\Seeder;
use LogicException;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->isLocal()) {
            throw new LogicException('DemoSeeder may only be run in the local environment.');
        }

        $admin = User::query()->firstOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'JanaNews Administrator',
                'password' => 'password',
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );

        if ($admin->email_verified_at === null) {
            $admin->forceFill(['email_verified_at' => now()])->save();
        }

        for ($index = 1; $index <= 5; $index++) {
            $slug = "demo-contributor-{$index}";

            if (! Contributor::query()->where('slug', $slug)->exists()) {
                Contributor::factory()->create([
                    'name' => "নমুনা লেখক {$index}",
                    'name_en' => "Demo Contributor {$index}",
                    'slug' => $slug,
                ]);
            }
        }

        foreach ([
            ['name' => 'জাতীয়', 'slug' => 'demo-national'],
            ['name' => 'সংবাদ', 'slug' => 'demo-news'],
            ['name' => 'নমুনা', 'slug' => 'demo-sample'],
        ] as $tag) {
            if (! Tag::query()->where('slug', $tag['slug'])->exists()) {
                Tag::factory()->create($tag);
            }
        }

        $category = Category::query()->where('slug', 'bangladesh')->firstOrFail();

        for ($index = 1; $index <= 10; $index++) {
            $slug = "demo-draft-article-{$index}";

            if (! Article::query()->where('slug', $slug)->exists()) {
                Article::factory()->create([
                    'author_id' => $admin->getKey(),
                    'category_id' => $category->getKey(),
                    'title' => "নমুনা আর্কাইভ সংবাদ {$index}",
                    'slug' => $slug,
                ]);
            }
        }
    }
}
