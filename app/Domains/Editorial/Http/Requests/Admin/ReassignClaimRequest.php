<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

use App\Domains\Identity\Models\User;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class ReassignClaimRequest extends ArticleWorkflowRequest
{
    protected function ability(): string
    {
        return 'reassign';
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'assigned_editor_id' => [
                'required',
                'integer',
                Rule::exists('users', 'id')->where('is_active', true)->whereNull('deleted_at'),
            ],
            'remarks' => ['nullable', 'string', 'max:5000'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $assignee = User::query()->find($this->integer('assigned_editor_id'));

            if ($assignee === null || ! $assignee->hasPermission('articles.claim')) {
                $validator->errors()->add(
                    'assigned_editor_id',
                    'নির্বাচিত কর্মীর সংবাদ দাবি করার অনুমতি নেই।',
                );
            }
        });
    }
}
