<?php

namespace App\Domains\Contributors\Http\Requests\Admin;

use App\Domains\Contributors\Enums\ContributorType;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Media\Enums\MediaType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ContributorSaveRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $nameEn = $this->input('name_en');
        $slug = $this->input('slug');

        if (is_string($nameEn) && blank($slug)) {
            $this->merge(['slug' => Str::slug($nameEn)]);
        }

        $profileMediaId = $this->input('profile_media_id');

        $normalized = [
            'is_active' => $this->boolean('is_active'),
        ];

        if ($this->exists('profile_media_id')) {
            $normalized['profile_media_id'] = is_numeric($profileMediaId)
                ? (int) $profileMediaId
                : $profileMediaId;
        }

        $this->merge($normalized);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $contributor = $this->route('contributor');
        $slug = Rule::unique('contributors', 'slug');

        if ($contributor instanceof Contributor) {
            $slug->ignore($contributor);
        }

        return [
            'name' => ['required', 'string', 'max:80'],
            'name_en' => ['nullable', 'string', 'max:80'],
            'slug' => ['required', 'string', 'max:191', $slug],
            'designation' => ['nullable', 'string', 'max:80'],
            'bio' => ['nullable', 'string', 'max:600'],
            'profile_media_id' => [
                'nullable',
                'integer',
                Rule::exists('media', 'id')
                    ->where('media_type', MediaType::Image->value)
                    ->whereNull('deleted_at'),
            ],
            'contributor_type' => ['required', Rule::enum(ContributorType::class)],
            'is_active' => ['required', 'boolean'],
        ];
    }
}
