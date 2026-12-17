<?php

namespace App\Domains\Engagement\Http\Requests\Public;

use App\Domains\Readers\Models\Reader;
use Illuminate\Foundation\Http\FormRequest;

class StoreCommentRequest extends FormRequest
{
    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        $reader = $this->user('reader');
        $isVerifiedReader = $reader instanceof Reader && $reader->hasVerifiedEmail();

        return [
            'body' => ['required', 'string', 'min:1', 'max:1500'],
            'parent_id' => ['nullable', 'integer', 'exists:comments,id'],
            'website' => ['nullable', 'prohibited'],
            'name' => $isVerifiedReader
                ? ['prohibited']
                : ['required', 'string', 'max:150'],
            'email' => $isVerifiedReader
                ? ['prohibited']
                : ['required', 'email:rfc', 'max:191'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'body.required' => 'মন্তব্য লিখুন।',
            'body.max' => 'মন্তব্য ৫০০০ অক্ষরের মধ্যে লিখুন।',
            'parent_id.exists' => 'উত্তর দেওয়ার মন্তব্যটি পাওয়া যায়নি।',
            'website.prohibited' => 'অনুরোধটি গ্রহণ করা যায়নি।',
            'name.required' => 'আপনার নাম লিখুন।',
            'name.max' => 'নাম ১৫০ অক্ষরের মধ্যে লিখুন।',
            'email.required' => 'আপনার ইমেইল লিখুন।',
            'email.email' => 'সঠিক ইমেইল ঠিকানা লিখুন।',
            'email.max' => 'ইমেইল ১৯১ অক্ষরের মধ্যে লিখুন।',
        ];
    }
}
