<?php

namespace App\Domains\Readers\Http\Requests;

use App\Domains\Media\Models\Media;
use App\Domains\Readers\Models\Reader;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReaderProfileUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user('reader') instanceof Reader;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:20'],
            'avatar_media_id' => [
                'nullable',
                'integer',
                Rule::exists(Media::class, 'id')
                    ->where('media_type', 'image')
                    ->whereNull('deleted_at'),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'আপনার নাম লিখুন।',
            'name.max' => 'নাম ১৫০ অক্ষরের মধ্যে হতে হবে।',
            'phone.max' => 'ফোন নম্বর ২০ অক্ষরের মধ্যে হতে হবে।',
            'avatar_media_id.exists' => 'নির্বাচিত ছবিটি ব্যবহার করা যাচ্ছে না।',
        ];
    }
}
