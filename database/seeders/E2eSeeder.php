<?php

namespace Database\Seeders;

use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use Illuminate\Database\Seeder;

class E2eSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            CategorySeeder::class,
            HomepageSectionSeeder::class,
            SiteSettingSeeder::class,
        ]);

        User::query()->updateOrCreate(
            ['email' => 'super_admin@jananews.test'],
            [
                'name' => 'JanaNews24 E2E Super Admin',
                'phone' => null,
                'password' => 'password',
                'role' => StaffRole::SuperAdmin->value,
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );
    }
}
