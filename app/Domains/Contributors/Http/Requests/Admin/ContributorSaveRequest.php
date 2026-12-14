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

        $userId = $this->input('user_id');
        $profileMediaId = $this->input('profile_media_id');

        $normalized = [
            'user_id' => is_numeric($userId) ? (int) $userId : $userId,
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
        $userId = Rule::unique('contributors', 'user_id');

        if ($contributor instanceof Contributor) {
            $slug->ignore($contributor);
            $userId->ignore($contributor);
        }

        return [
            'name' => ['required', 'string', 'max:150'],
            'name_en' => ['nullable', 'string', 'max:150'],
            'slug' => ['required', 'string', 'max:191', $slug],
            'designation' => ['nullable', 'string', 'max:150'],
            'bio' => ['nullable', 'string'],
            'profile_media_id' => [
                'nullable',
                'integer',
                Rule::exists('media', 'id')
                    ->where('media_type', MediaType::Image->value)
                    ->whereNull('deleted_at'),
            ],
            'contributor_type' => ['required', Rule::enum(ContributorType::class)],
            'user_id' => [
                'nullable',
                'integer',
                'exists:users,id',
                $userId,
            ],
            'is_active' => ['required', 'boolean'],
        ];
    }
}
