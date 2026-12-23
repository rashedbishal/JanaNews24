<?php

namespace Database\Seeders;

use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Domains\Readers\Models\Reader;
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

        // Articles, media, readers (reader1..6@example.com), galleries, comments,
        // ads and analytics for the browser tests.
        $this->call(FakeDataSeeder::class);

        $this->readers();
    }

    private function staff(): void
    {
        $this->account('super_admin@jananews.test', 'E2E Super Admin', StaffRole::SuperAdmin, 'en');
        $this->account('super_admin_bn@jananews.test', 'E2E Super Admin Bangla', StaffRole::SuperAdmin, 'bn');

        $all = array_map(static fn (AdminPermission $p): string => $p->value, AdminPermission::cases());
        $viewOnly = array_values(array_filter($all, static fn (string $p): bool => str_ends_with($p, '.view')));

        $this->grant($this->account('admin_broad@jananews.test', 'E2E Broad Admin', StaffRole::Admin, 'en'), $all);
        $this->grant($this->account('admin_view@jananews.test', 'E2E View Only Admin', StaffRole::Admin, 'en'), $viewOnly);
        $this->account('admin_none@jananews.test', 'E2E No Grants Admin', StaffRole::Admin, 'en');

        // AA-07: create/edit stored without the matching view grant (bypasses the
        // dependency expansion the admin form applies).
        $this->grant(
            $this->account('admin_edit_noview@jananews.test', 'E2E Edit Without View', StaffRole::Admin, 'en'),
            [AdminPermission::ArticlesCreate->value, AdminPermission::ArticlesEdit->value, AdminPermission::CategoriesCreate->value],
        );

        $this->account('admin_inactive@jananews.test', 'E2E Inactive Admin', StaffRole::Admin, 'en', active: false);
    }

    private function readers(): void
    {
        $this->reader('reader_unverified@example.com', 'E2E Unverified Reader', verified: false);
        // Owns no bookmarks, so bookmark tests start from an empty list.
        $this->reader('reader_fresh@example.com', 'E2E Fresh Reader');
        $this->reader('reader_inactive@example.com', 'E2E Inactive Reader', active: false);
    }

    private function account(string $email, string $name, StaffRole $role, string $locale, bool $active = true): User
    {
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
        DB::table('user_permissions')->where('user_id', $user->getKey())->delete();
        DB::table('user_permissions')->insert(array_map(
            static fn (string $permission): array => [
                'user_id' => $user->getKey(),
                'permission' => $permission,
                'created_at' => now(),
            ],
            $permissions,
        ));
    }

    private function reader(string $email, string $name, bool $verified = true, bool $active = true): Reader
    {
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
