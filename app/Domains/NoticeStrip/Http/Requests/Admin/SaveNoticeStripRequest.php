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
            'message_json.required' => 'নোটিশের লেখা লিখুন।',
            'message_json.array' => 'নোটিশের লেখা সঠিক নয়।',
            'speed.required' => 'স্ক্রলিং গতি নির্বাচন করুন।',
            'speed.in' => 'নির্বাচিত স্ক্রলিং গতি সঠিক নয়।',
            'starts_at.date' => 'শুরুর সময়টি সঠিক নয়।',
            'ends_at.date' => 'শেষের সময়টি সঠিক নয়।',
        ];
    }
}
