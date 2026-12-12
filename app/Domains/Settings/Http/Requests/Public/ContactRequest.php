<?php

namespace App\Domains\Settings\Http\Requests\Public;

use Illuminate\Foundation\Http\FormRequest;

class ContactRequest extends FormRequest
{
    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email:rfc', 'max:191'],
            'message' => ['required', 'string', 'max:5000'],
            'website' => ['nullable', 'prohibited'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'আপনার নাম লিখুন।',
            'name.max' => 'নাম ১৫০ অক্ষরের মধ্যে লিখুন।',
            'email.required' => 'আপনার ইমেইল ঠিকানা লিখুন।',
            'email.email' => 'সঠিক ইমেইল ঠিকানা লিখুন।',
            'email.max' => 'ইমেইল ১৯১ অক্ষরের মধ্যে লিখুন।',
            'message.required' => 'আপনার বার্তা লিখুন।',
            'message.max' => 'বার্তা ৫০০০ অক্ষরের মধ্যে লিখুন।',
            'website.prohibited' => 'অনুরোধটি গ্রহণ করা যায়নি।',
        ];
    }
}
