<?php

namespace App\Domains\Media\Http\Requests\Admin;

use App\Domains\Media\Enums\MediaType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use LogicException;

class InitializeMediaUploadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user('web') !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'type' => ['required', 'string', Rule::in([
                MediaType::Image->value,
                MediaType::Video->value,
            ])],
            'name' => ['required', 'string', 'max:255'],
            'size' => ['required', 'integer', 'min:1'],
            'mime' => ['nullable', 'string', 'max:100'],
            'chunk_size' => [
                'required',
                'integer',
                'min:'.(int) config('media.min_chunk_bytes'),
                'max:'.(int) config('media.max_chunk_bytes'),
            ],
            'total_chunks' => [
                'required',
                'integer',
                'min:1',
                'max:'.(int) config('media.max_chunks'),
            ],
            'checksum' => ['nullable', 'string', 'regex:/\A[a-f0-9]{64}\z/i'],
        ];
    }

    /**
     * @return array{
     *     type: string,
     *     name: string,
     *     size: int|string,
     *     mime: string|null,
     *     chunk_size: int|string,
     *     total_chunks: int|string,
     *     checksum?: string|null
     * }
     */
    public function uploadData(): array
    {
        $data = $this->validated();
        $type = $data['type'] ?? null;
        $name = $data['name'] ?? null;
        $size = $data['size'] ?? null;
        $mime = $data['mime'] ?? null;
        $chunkSize = $data['chunk_size'] ?? null;
        $totalChunks = $data['total_chunks'] ?? null;
        $checksum = $data['checksum'] ?? null;

        if (
            ! is_string($type)
            || ! in_array($type, [MediaType::Image->value, MediaType::Video->value], true)
            || ! is_string($name)
            || (! is_int($size) && ! is_string($size))
            || ($mime !== null && ! is_string($mime))
            || (! is_int($chunkSize) && ! is_string($chunkSize))
            || (! is_int($totalChunks) && ! is_string($totalChunks))
            || ($checksum !== null && ! is_string($checksum))
        ) {
            throw new LogicException('Validated media upload session data has an unexpected shape.');
        }

        return [
            'type' => $type,
            'name' => $name,
            'size' => $size,
            'mime' => $mime,
            'chunk_size' => $chunkSize,
            'total_chunks' => $totalChunks,
            'checksum' => $checksum,
        ];
    }
}
