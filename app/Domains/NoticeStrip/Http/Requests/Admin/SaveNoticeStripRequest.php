<?php

namespace App\Domains\NoticeStrip\Http\Requests\Admin;

use App\Domains\NoticeStrip\Enums\NoticeSpeed;
use App\Domains\NoticeStrip\Support\NoticeStripSchema;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;
use InvalidArgumentException;

class SaveNoticeStripRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'message_json' => ['required', 'array'],
            'speed' => ['required', Rule::in(array_column(NoticeSpeed::cases(), 'value'))],
            'is_active' => ['required', 'boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $content = $this->input('message_json');

            if (! is_array($content)) {
                return;
            }

            try {
                app(NoticeStripSchema::class)->validate($content);
            } catch (InvalidArgumentException $exception) {
                $validator->errors()->add('message_json', $exception->getMessage());
            }
        });
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'message_json.required' => __('requests.notice_strip.message_required'),
            'message_json.array' => __('requests.notice_strip.message_invalid'),
            'speed.required' => __('requests.notice_strip.speed_required'),
            'speed.in' => __('requests.notice_strip.speed_invalid'),
            'starts_at.date' => __('requests.notice_strip.starts_at_invalid'),
            'ends_at.date' => __('requests.notice_strip.ends_at_invalid'),
        ];
    }
}
