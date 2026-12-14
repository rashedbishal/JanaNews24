<?php

namespace App\Domains\Media\Http\Requests\Admin;

use App\Domains\Media\Enums\MediaType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MediaUploadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'type' => [
                'required',
                'string',
                Rule::in([MediaType::Image->value, MediaType::Video->value]),
            ],
            'files' => ['required', 'array', 'min:1', 'max:20'],
            'files.*' => ['required', 'file'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'type.required' => 'আপলোডের ধরন নির্বাচন করুন।',
            'type.in' => 'শুধু ছবি অথবা ভিডিও আপলোড করা যাবে।',
            'files.required' => 'আপলোডের জন্য অন্তত একটি ফাইল নির্বাচন করুন।',
            'files.*.uploaded' => 'ফাইলটি আপলোড করা যায়নি। এটি সার্ভারের সর্বোচ্চ আপলোড সীমার চেয়ে বড় হতে পারে।',
            'files.*.file' => 'নির্বাচিত ফাইলটি বৈধ নয়।',
        ];
    }
}
