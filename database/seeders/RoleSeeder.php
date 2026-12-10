<?php

namespace Database\Seeders;

use App\Domains\Identity\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    /**
     * @var array<string, string>
     */
    private const ROLES = [
        'super_admin' => 'সুপার অ্যাডমিন',
        'admin' => 'অ্যাডমিন',
        'editor_in_chief' => 'প্রধান সম্পাদক',
        'managing_editor' => 'ব্যবস্থাপনা সম্পাদক',
        'news_editor' => 'বার্তা সম্পাদক',
        'sub_editor' => 'সহ-সম্পাদক',
        'reporter' => 'প্রতিবেদক',
        'photographer' => 'আলোকচিত্রী',
        'video_editor' => 'ভিডিও সম্পাদক',
        'ad_manager' => 'বিজ্ঞাপন ব্যবস্থাপক',
    ];

    public function run(): void
    {
        foreach (self::ROLES as $name => $displayName) {
            Role::query()->updateOrCreate(
                ['name' => $name],
                [
                    'display_name' => $displayName,
                    'is_system' => true,
                ],
            );
        }
    }
}
