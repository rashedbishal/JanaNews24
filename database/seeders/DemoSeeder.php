<?php

namespace Database\Seeders;

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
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

        foreach (Role::query()->orderBy('name')->get() as $role) {
            $user = User::query()->firstOrCreate(
                ['email' => $role->name.'@jananews.test'],
                [
                    'name' => $role->display_name,
                    'password' => 'password',
                    'is_active' => true,
                    'email_verified_at' => now(),
                ],
            );

            if ($user->email_verified_at === null) {
                $user->forceFill(['email_verified_at' => now()])->save();
            }

            $role->users()->syncWithoutDetaching([
                $user->getKey() => [
                    'assigned_by' => null,
                    'assigned_at' => now(),
                ],
            ]);
        }

        $superAdminRole = Role::query()->where('name', 'super_admin')->firstOrFail();
        $superAdminRole->permissions()->sync(Permission::query()->pluck('id')->all());
        app(PermissionResolver::class)->forgetForRole($superAdminRole);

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

        $reporter = User::query()->where('email', 'reporter@jananews.test')->firstOrFail();
        $category = Category::query()->where('slug', 'bangladesh')->firstOrFail();

        for ($index = 1; $index <= 10; $index++) {
            $slug = "demo-draft-article-{$index}";

            if (! Article::query()->where('slug', $slug)->exists()) {
                Article::factory()->create([
                    'author_id' => $reporter->getKey(),
                    'category_id' => $category->getKey(),
                    'title' => "নমুনা খসড়া সংবাদ {$index}",
                    'slug' => $slug,
                ]);
            }
        }
    }
}
