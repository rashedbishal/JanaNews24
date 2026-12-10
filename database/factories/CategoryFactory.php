<?php

namespace Database\Factories;

use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Category>
 */
class CategoryFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->sentence(2);

        return [
            'name' => $name,
            'name_en' => $name,
            'slug' => Str::slug($name).'-'.fake()->unique()->numerify('####'),
            'kind' => CategoryKind::Editorial->value,
            'show_in_menu' => true,
            'display_order' => 0,
            'is_active' => true,
        ];
    }
}
