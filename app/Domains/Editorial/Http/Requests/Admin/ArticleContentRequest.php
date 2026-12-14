<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

use App\Domains\Geography\Models\District;
use App\Domains\Geography\Models\Upazila;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use App\Support\TipTap\TipTapReferences;
use App\Support\TipTap\TipTapSchema;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;
use InvalidArgumentException;

class ArticleContentRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $body = $this->input('body');

        if (is_string($body)) {
            $decodedBody = json_decode($body, true);

            if (is_array($decodedBody)) {
                $this->merge(['body' => $decodedBody]);
            }
        }

        $this->merge([
            'slug' => blank($this->input('slug')) ? null : $this->input('slug'),
            'is_sponsored' => $this->boolean('is_sponsored'),
            'allow_comments' => $this->has('allow_comments')
                ? $this->boolean('allow_comments')
                : true,
        ]);
    }

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $activeEditorialCategory = Rule::exists('categories', 'id')
            ->where('kind', 'editorial')
            ->where('is_active', true);
        $activeContributor = Rule::exists('contributors', 'id')
            ->where('is_active', true)
            ->whereNull('deleted_at');

        return [
            'title' => ['required', 'string', 'max:500'],
            'slug' => ['nullable', 'string', 'max:191', 'regex:/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/'],
            'subtitle' => ['nullable', 'string', 'max:500'],
            'summary' => ['nullable', 'string', 'max:1000'],
            'body' => ['required', 'array'],
            'primary_category_id' => ['required', 'integer', $activeEditorialCategory],
            'secondary_category_ids' => ['nullable', 'array'],
            'secondary_category_ids.*' => ['required', 'integer', 'distinct', $activeEditorialCategory],
            'tag_ids' => ['nullable', 'array'],
            'tag_ids.*' => ['required', 'integer', 'distinct', Rule::exists('tags', 'id')],
            'authors' => ['nullable', 'array'],
            'authors.*' => ['required', 'array:contributor_id,contribution'],
            'authors.*.contributor_id' => ['required', 'integer', 'distinct', $activeContributor],
            'authors.*.contribution' => ['nullable', 'string', 'max:100'],
            'featured_media_id' => [
                'nullable',
                'integer',
                Rule::exists('media', 'id')
                    ->where('media_type', 'image')
                    ->whereNull('deleted_at'),
            ],
            'featured_image_caption' => ['nullable', 'string', 'max:500'],
            'featured_image_credit' => ['nullable', 'string', 'max:255'],
            'attached_media' => ['nullable', 'array'],
            'attached_media.*' => ['required', 'array:media_id,external_video_id,order,caption_override'],
            'attached_media.*.media_id' => [
                'nullable',
                'integer',
                Rule::exists('media', 'id')->whereNull('deleted_at'),
            ],
            'attached_media.*.external_video_id' => [
                'nullable',
                'integer',
                Rule::exists('external_videos', 'id')->whereNull('deleted_at'),
            ],
            'attached_media.*.order' => ['required', 'integer', 'min:0', 'max:65535'],
            'attached_media.*.caption_override' => ['nullable', 'string', 'max:1000'],
            'locations' => ['nullable', 'array'],
            'locations.*' => ['required', 'array:division_id,district_id,upazila_id'],
            'locations.*.division_id' => ['required', 'integer', Rule::exists('divisions', 'id')],
            'locations.*.district_id' => ['nullable', 'integer', Rule::exists('districts', 'id')],
            'locations.*.upazila_id' => ['nullable', 'integer', Rule::exists('upazilas', 'id')],
            'meta_title' => ['nullable', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string', 'max:500'],
            'canonical_url' => ['nullable', 'url', 'max:500'],
            'is_sponsored' => ['required', 'boolean'],
            'sponsor_name' => [
                Rule::requiredIf($this->boolean('is_sponsored')),
                'nullable',
                'string',
                'max:150',
            ],
            'allow_comments' => ['required', 'boolean'],
            'priority' => ['nullable', 'integer', 'between:0,255'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $this->validateCategories($validator);
            $this->validateTipTapBody($validator);
            $this->validateAttachedMedia($validator);
            $this->validateGeography($validator);
        });
    }

    private function validateCategories(Validator $validator): void
    {
        $primaryId = (int) $this->input('primary_category_id');
        $secondaryIds = $this->input('secondary_category_ids', []);

        if (! is_array($secondaryIds)) {
            return;
        }

        foreach ($secondaryIds as $index => $categoryId) {
            if ((int) $categoryId === $primaryId) {
                $validator->errors()->add(
                    "secondary_category_ids.{$index}",
                    'প্রাথমিক বিভাগকে আবার অতিরিক্ত বিভাগ হিসেবে নির্বাচন করা যাবে না।',
                );
            }
        }
    }

    private function validateTipTapBody(Validator $validator): void
    {
        $body = $this->input('body');

        if (! is_array($body)) {
            return;
        }

        try {
            app(TipTapSchema::class)->validate($body);
        } catch (InvalidArgumentException) {
            $validator->errors()->add('body', 'সংবাদের মূল লেখায় অননুমোদিত বা ভুল ফরম্যাটের বিষয়বস্তু রয়েছে।');

            return;
        }

        $references = TipTapReferences::extract($body);
        $availableMediaIds = Media::query()
            ->whereIn('id', $references['media_ids'])
            ->pluck('id')
            ->map(static fn (int|string $id): int => (int) $id)
            ->all();

        if (count($availableMediaIds) !== count($references['media_ids'])) {
            $validator->errors()->add('body', 'লেখায় ব্যবহৃত একটি ছবি আর উপলভ্য নেই।');
        }

        $availableVideoIds = ExternalVideo::query()
            ->whereIn('id', $references['external_video_ids'])
            ->pluck('id')
            ->map(static fn (int|string $id): int => (int) $id)
            ->all();

        if (count($availableVideoIds) !== count($references['external_video_ids'])) {
            $validator->errors()->add('body', 'লেখায় ব্যবহৃত একটি ভিডিও আর উপলভ্য নেই।');
        }
    }

    private function validateAttachedMedia(Validator $validator): void
    {
        $attachments = $this->input('attached_media', []);

        if (! is_array($attachments)) {
            return;
        }

        foreach ($attachments as $index => $attachment) {
            if (! is_array($attachment)) {
                continue;
            }

            $hasMedia = filled($attachment['media_id'] ?? null);
            $hasExternalVideo = filled($attachment['external_video_id'] ?? null);

            if ($hasMedia === $hasExternalVideo) {
                $validator->errors()->add(
                    "attached_media.{$index}.media_id",
                    'একটি ছবি/ভিডিও ফাইল অথবা একটি এমবেড ভিডিও নির্বাচন করুন।',
                );

                continue;
            }

            if ($hasMedia) {
                $media = Media::query()->find((int) $attachment['media_id']);

                if (
                    ! $media instanceof Media
                    || ! in_array($media->media_type, [MediaType::Image, MediaType::Video], true)
                ) {
                    $validator->errors()->add(
                        "attached_media.{$index}.media_id",
                        'সংযুক্ত ফাইল হিসেবে শুধু ছবি বা ভিডিও ব্যবহার করা যাবে।',
                    );
                }
            }
        }
    }

    private function validateGeography(Validator $validator): void
    {
        $locations = $this->input('locations', []);

        if (! is_array($locations)) {
            return;
        }

        foreach ($locations as $index => $location) {
            if (! is_array($location) || ! isset($location['division_id'])) {
                continue;
            }

            $divisionId = (int) $location['division_id'];
            $districtId = isset($location['district_id']) ? (int) $location['district_id'] : null;
            $upazilaId = isset($location['upazila_id']) ? (int) $location['upazila_id'] : null;

            if ($districtId !== null) {
                $district = District::query()->find($districtId);

                if ($district !== null && (int) $district->division_id !== $divisionId) {
                    $validator->errors()->add(
                        "locations.{$index}.district_id",
                        'জেলাটি নির্বাচিত বিভাগের অন্তর্ভুক্ত নয়।',
                    );
                }
            }

            if ($upazilaId !== null) {
                if ($districtId === null) {
                    $validator->errors()->add(
                        "locations.{$index}.upazila_id",
                        'উপজেলা নির্বাচনের আগে জেলা নির্বাচন করুন।',
                    );

                    continue;
                }

                $upazila = Upazila::query()->find($upazilaId);

                if ($upazila !== null && (int) $upazila->district_id !== $districtId) {
                    $validator->errors()->add(
                        "locations.{$index}.upazila_id",
                        'উপজেলাটি নির্বাচিত জেলার অন্তর্ভুক্ত নয়।',
                    );
                }
            }
        }
    }
}
