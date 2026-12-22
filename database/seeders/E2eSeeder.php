<?php

namespace Database\Seeders;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Domains\Readers\Models\Reader;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Deterministic fixtures for the Playwright browser suite (tests/e2e).
 *
 * Runs only against the disposable `*_e2e` database (see playwright.config.ts).
 * Every account below uses the password "password".
 */
class E2eSeeder extends Seeder
{
    public const PASSWORD = 'password';

    public function run(): void
    {
        $this->call([
            CategorySeeder::class,
            HomepageSectionSeeder::class,
            SiteSettingSeeder::class,
        ]);

        $this->staff();
        $this->call(FakeDataSeeder::class);
        $this->readers();

        $limitedAdmin = $this->account(
            'limited_admin@jananews.test',
            'JanaNews24 E2E Limited Admin',
            StaffRole::Admin,
            'en',
        );
        $this->grant($limitedAdmin, [AdminPermission::ArticlesView->value]);

        $superAdmin = User::query()
            ->where('email', 'super_admin@jananews.test')
            ->firstOrFail();

        $this->articleFixtures($superAdmin);

        DB::table('site_settings')
            ->where('setting_key', 'uploads.max_image_mb')
            ->update(['setting_value' => json_encode(1)]);
    }

    private function staff(): void
    {
        $this->account(
            'super_admin@jananews.test',
            'E2E Super Admin',
            StaffRole::SuperAdmin,
            'en',
        );
        $this->account(
            'super_admin_bn@jananews.test',
            'E2E Super Admin Bangla',
            StaffRole::SuperAdmin,
            'bn',
        );

        $all = array_map(
            static fn (AdminPermission $permission): string => $permission->value,
            AdminPermission::cases(),
        );
        $viewOnly = array_values(array_filter(
            $all,
            static fn (string $permission): bool => str_ends_with($permission, '.view'),
        ));

        $this->grant(
            $this->account(
                'admin_broad@jananews.test',
                'E2E Broad Admin',
                StaffRole::Admin,
                'en',
            ),
            $all,
        );
        $this->grant(
            $this->account(
                'admin_view@jananews.test',
                'E2E View Only Admin',
                StaffRole::Admin,
                'en',
            ),
            $viewOnly,
        );
        $this->account(
            'admin_none@jananews.test',
            'E2E No Grants Admin',
            StaffRole::Admin,
            'en',
        );

        // AA-07 stores grants without the dependency expansion applied by the admin form.
        $this->grant(
            $this->account(
                'admin_edit_noview@jananews.test',
                'E2E Edit Without View',
                StaffRole::Admin,
                'en',
            ),
            [
                AdminPermission::ArticlesCreate->value,
                AdminPermission::ArticlesEdit->value,
                AdminPermission::CategoriesCreate->value,
            ],
        );

        $this->account(
            'admin_inactive@jananews.test',
            'E2E Inactive Admin',
            StaffRole::Admin,
            'en',
            active: false,
        );
    }

    private function readers(): void
    {
        $this->reader(
            'reader_unverified@example.com',
            'E2E Unverified Reader',
            verified: false,
        );
        $this->reader('reader_fresh@example.com', 'E2E Fresh Reader');
        $this->reader(
            'reader_inactive@example.com',
            'E2E Inactive Reader',
            active: false,
        );
    }

    private function articleFixtures(User $superAdmin): void
    {
        $category = Category::query()
            ->where('kind', CategoryKind::Editorial->value)
            ->orderBy('id')
            ->firstOrFail();
        $body = [
            'type' => 'doc',
            'content' => [[
                'type' => 'paragraph',
                'content' => [[
                    'type' => 'text',
                    'text' => 'E2E public article body',
                ]],
            ]],
        ];

        foreach ([
            [
                'slug' => 'e2e-public-story',
                'title' => 'E2E Public Story',
                'status' => ArticleStatus::Published,
            ],
            [
                'slug' => 'e2e-editable-story',
                'title' => 'E2E Editable Story',
                'status' => ArticleStatus::Published,
            ],
            [
                'slug' => 'e2e-archived-story',
                'title' => 'E2E Archived Story',
                'status' => ArticleStatus::Archived,
            ],
            [
                'slug' => 'e2e-scheduled-story',
                'title' => 'E2E Scheduled Story',
                'status' => ArticleStatus::Scheduled,
            ],
        ] as $story) {
            Article::query()->updateOrCreate(
                ['slug' => $story['slug']],
                [
                    'author_id' => $superAdmin->getKey(),
                    'category_id' => $category->getKey(),
                    'title' => $story['title'],
                    'body' => $body,
                    'body_plain_text' => 'E2E public article body',
                    'status' => $story['status']->value,
                    'published_at' => now()->subMinute(),
                    'go_live_at' => $story['status'] === ArticleStatus::Scheduled
                        ? now()->addDay()
                        : now()->subMinute(),
                    'allow_comments' => true,
                ],
            );
        }

        $publicArticle = Article::query()
            ->where('slug', 'e2e-public-story')
            ->firstOrFail();

        if (! Comment::query()->where('article_id', $publicArticle->getKey())->exists()) {
            Comment::factory()->count(225)->create([
                'article_id' => $publicArticle->getKey(),
                'status' => CommentStatus::Pending->value,
            ]);
        }
    }

    private function account(
        string $email,
        string $name,
        StaffRole $role,
        string $locale,
        bool $active = true,
    ): User {
        $user = User::query()->updateOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'phone' => null,
                'password' => self::PASSWORD,
                'is_active' => $active,
                'ui_locale' => $locale,
                'email_verified_at' => now(),
            ],
        );
        $user->forceFill(['role' => $role->value])->save();

        return $user;
    }

    /** @param list<string> $permissions */
    private function grant(User $user, array $permissions): void
    {
        DB::table('user_permissions')
            ->where('user_id', $user->getKey())
            ->delete();
        DB::table('user_permissions')->insert(array_map(
            static fn (string $permission): array => [
                'user_id' => $user->getKey(),
                'permission' => $permission,
                'created_at' => now(),
            ],
            $permissions,
        ));
    }

    private function reader(
        string $email,
        string $name,
        bool $verified = true,
        bool $active = true,
    ): Reader {
        return Reader::query()->updateOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password_hash' => bcrypt(self::PASSWORD),
                'is_active' => $active,
                'email_verified_at' => $verified ? now() : null,
            ],
        );
    }
}
