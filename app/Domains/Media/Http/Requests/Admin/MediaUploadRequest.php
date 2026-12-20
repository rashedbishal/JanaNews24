<?php

namespace App\Domains\Media\Http\Requests\Admin;

use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Support\IniSize;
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
        $uploadLimitBytes = IniSize::toBytes(ini_get('upload_max_filesize'));
        $uploadLimit = $uploadLimitBytes === null
            ? 'unlimited'
            : (string) max(1, (int) floor($uploadLimitBytes / 1024 / 1024));

        return [
            'type.required' => __('media.choose_type'),
            'type.in' => __('media.unsupported_type'),
            'files.required' => __('media.choose_file'),
            'files.*.uploaded' => __('media.php_upload_too_large', ['limit' => $uploadLimit]),
            'files.*.file' => __('media.invalid_file'),
        ];
    }
}
