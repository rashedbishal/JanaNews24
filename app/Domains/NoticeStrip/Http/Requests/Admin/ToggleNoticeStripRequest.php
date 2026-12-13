<?php

namespace App\Domains\NoticeStrip\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ToggleNoticeStripRequest extends FormRequest
{
    /**
     * @return array<string, string>
     */
    public function rules(): array
    {
        return ['is_active' => 'required|boolean'];
    }
}
