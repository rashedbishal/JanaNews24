<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ArticleWorkflowRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }
}
