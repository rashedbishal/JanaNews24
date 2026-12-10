<?php

namespace Database\Seeders;

use App\Domains\Identity\Models\Permission;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            foreach (Permission::NAMES as $name) {
                [$module, $action] = explode('.', $name, 2);

                Permission::query()->updateOrCreate(
                    ['name' => $name],
                    ['module' => $module, 'action' => $action],
                );
            }

            Permission::query()->whereNotIn('name', Permission::NAMES)->delete();
        });
    }
}
