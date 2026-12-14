<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Geography\Models\District;
use App\Domains\Geography\Models\Division;
use App\Domains\Geography\Models\Upazila;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use App\Support\TipTap\TipTapPlainText;
use App\Support\TipTap\TipTapReferences;
use App\Support\TipTap\TipTapSchema;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

class ArticleDataBuilder
{
    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function build(array $data): array
    {
        $body = $data['body'] ?? null;

        if (! is_array($body)) {
            throw ValidationException::withMessages([
                'body' => 'সংবাদের মূল লেখা সঠিক নয়।',
            ]);
        }

        app(TipTapSchema::class)->validate($body);

        $primaryCategoryId = (int) $data['primary_category_id'];
        $secondaryCategoryIds = array_map(
            static fn (mixed $id): int => (int) $id,
            $data['secondary_category_ids'] ?? [],
        );
        $tagIds = array_map(
            static fn (mixed $id): int => (int) $id,
            $data['tag_ids'] ?? [],
        );
        $authors = $data['authors'] ?? [];
        $locations = $data['locations'] ?? [];
        $references = TipTapReferences::extract($body);

        $primaryCategory = Category::query()
            ->where('kind', CategoryKind::Editorial->value)
            ->where('is_active', true)
            ->findOrFail($primaryCategoryId);
        $categoriesSnapshot = [[
            'id' => $primaryCategoryId,
            'name' => $primaryCategory->name,
            'slug' => $primaryCategory->slug,
            'is_primary' => true,
        ]];

        foreach ($secondaryCategoryIds as $categoryId) {
            $category = Category::query()
                ->where('kind', CategoryKind::Editorial->value)
                ->where('is_active', true)
                ->findOrFail($categoryId);
            $categoriesSnapshot[] = [
                'id' => $categoryId,
                'name' => $category->name,
                'slug' => $category->slug,
                'is_primary' => false,
            ];
        }

        $tagsSnapshot = [];

        foreach ($tagIds as $tagId) {
            $tag = Tag::query()->findOrFail($tagId);
            $tagsSnapshot[] = [
                'id' => $tagId,
                'name' => $tag->name,
                'slug' => $tag->slug,
            ];
        }

        $authorsSnapshot = [];

        foreach ($authors as $index => $author) {
            $contributorId = (int) $author['contributor_id'];
            $contributor = Contributor::query()
                ->where('is_active', true)
                ->whereNull('deleted_at')
                ->findOrFail($contributorId);
            $contribution = $author['contribution'] ?? null;

            $authorsSnapshot[] = [
                'contributor_id' => $contributorId,
                'name' => $contributor->name,
                'slug' => $contributor->slug,
                'order' => $index + 1,
                'contribution' => is_string($contribution) && $contribution !== ''
                    ? $contribution
                    : null,
            ];
        }

        $locationsSnapshot = [];

        foreach ($locations as $location) {
            $divisionId = (int) $location['division_id'];
            $division = Division::query()->findOrFail($divisionId);
            $districtId = isset($location['district_id']) ? (int) $location['district_id'] : null;
            $upazilaId = isset($location['upazila_id']) ? (int) $location['upazila_id'] : null;
            $names = ['division' => $division->name];

            if ($districtId !== null) {
                $district = District::query()->findOrFail($districtId);

                if ((int) $district->division_id !== $divisionId) {
                    throw ValidationException::withMessages([
                        'locations' => 'জেলাটি নির্বাচিত বিভাগের অন্তর্ভুক্ত নয়।',
                    ]);
                }

                $names['district'] = $district->name;
            }

            if ($upazilaId !== null) {
                if ($districtId === null) {
                    throw ValidationException::withMessages([
                        'locations' => 'উপজেলা নির্বাচনের আগে জেলা নির্বাচন করুন।',
                    ]);
                }

                $upazila = Upazila::query()->findOrFail($upazilaId);
                $district = District::query()->findOrFail($districtId);

                if ((int) $upazila->district_id !== $districtId) {
                    throw ValidationException::withMessages([
                        'locations' => 'উপজেলাটি নির্বাচিত জেলার অন্তর্ভুক্ত নয়।',
                    ]);
                }

                $names['upazila'] = $upazila->name;
            }

            $locationsSnapshot[] = [
                'division_id' => $divisionId,
                'district_id' => $districtId,
                'upazila_id' => $upazilaId,
                'names' => $names,
            ];
        }

        $mediaSnapshot = [];
        $seenMedia = [];
        $appendMedia = static function (
            ?int $mediaId,
            ?int $externalVideoId,
            ?string $captionOverride,
        ) use (&$mediaSnapshot, &$seenMedia): void {
            $reference = $mediaId !== null ? "media:{$mediaId}" : "video:{$externalVideoId}";

            if (isset($seenMedia[$reference])) {
                return;
            }

            $seenMedia[$reference] = true;
            $mediaSnapshot[] = [
                'media_id' => $mediaId,
                'external_video_id' => $externalVideoId,
                'order' => count($mediaSnapshot),
                'caption_override' => $captionOverride,
            ];
        };

        $mediaRecords = Media::query()
            ->whereIn('id', $references['media_ids'])
            ->get()
            ->keyBy(fn (Media $media): int => (int) $media->getKey());
        $videoRecords = ExternalVideo::query()
            ->whereIn('id', $references['external_video_ids'])
            ->get()
            ->keyBy(fn (ExternalVideo $video): int => (int) $video->getKey());

        if ($mediaRecords->count() !== count($references['media_ids'])) {
            throw ValidationException::withMessages([
                'body' => 'লেখায় ব্যবহৃত একটি ছবি আর উপলভ্য নেই।',
            ]);
        }

        if ($videoRecords->count() !== count($references['external_video_ids'])) {
            throw ValidationException::withMessages([
                'body' => 'লেখায় ব্যবহৃত একটি ভিডিও আর উপলভ্য নেই।',
            ]);
        }

        foreach ($mediaRecords as $media) {
            if ($media->media_type !== MediaType::Image) {
                throw ValidationException::withMessages([
                    'body' => 'লেখার ছবি হিসেবে শুধু ছবি ফাইল ব্যবহার করা যাবে।',
                ]);
            }
        }

        $this->assertEmbeddedSources($body, $mediaRecords, $videoRecords);

        foreach ($references['media_ids'] as $mediaId) {
            $appendMedia($mediaId, null, null);
        }

        foreach ($references['external_video_ids'] as $externalVideoId) {
            $appendMedia(null, $externalVideoId, null);
        }

        $attachedMedia = $data['attached_media'] ?? [];
        usort(
            $attachedMedia,
            static fn (array $left, array $right): int => (int) ($left['order'] ?? 0)
                <=> (int) ($right['order'] ?? 0),
        );
        $attachedMediaIds = array_values(array_filter(array_map(
            static fn (array $attachment): ?int => isset($attachment['media_id'])
                ? (int) $attachment['media_id']
                : null,
            $attachedMedia,
        )));
        $attachedMediaRecords = Media::query()
            ->whereIn('id', $attachedMediaIds)
            ->get()
            ->keyBy(fn (Media $media): int => (int) $media->getKey());

        foreach ($attachedMedia as $attachment) {
            $mediaId = isset($attachment['media_id']) ? (int) $attachment['media_id'] : null;
            $externalVideoId = isset($attachment['external_video_id'])
                ? (int) $attachment['external_video_id']
                : null;
            $captionOverride = $attachment['caption_override'] ?? null;

            if ($mediaId !== null) {
                $attachedMediaRecord = $attachedMediaRecords->get($mediaId);

                if (
                    ! $attachedMediaRecord instanceof Media
                    || ! in_array($attachedMediaRecord->media_type, [MediaType::Image, MediaType::Video], true)
                ) {
                    throw ValidationException::withMessages([
                        'attached_media' => 'সংযুক্ত ফাইল হিসেবে শুধু ছবি বা ভিডিও ব্যবহার করা যাবে।',
                    ]);
                }
            }

            $appendMedia(
                $mediaId,
                $externalVideoId,
                is_string($captionOverride) && $captionOverride !== '' ? $captionOverride : null,
            );
        }

        $featuredMediaId = isset($data['featured_media_id']) ? (int) $data['featured_media_id'] : null;

        if ($featuredMediaId !== null) {
            $featuredMedia = Media::query()->findOrFail($featuredMediaId);

            if ($featuredMedia->media_type !== MediaType::Image) {
                throw ValidationException::withMessages([
                    'featured_media_id' => 'প্রচ্ছদ ছবি হিসেবে একটি ছবি নির্বাচন করুন।',
                ]);
            }
        }

        return [
            'title' => $data['title'],
            'slug' => $data['slug'] ?? null,
            'subtitle' => $data['subtitle'] ?? null,
            'summary' => $data['summary'] ?? null,
            'body' => $body,
            'body_plain_text' => TipTapPlainText::extract($body),
            'category_id' => $primaryCategoryId,
            'featured_media_id' => $featuredMediaId,
            'featured_image_caption' => $data['featured_image_caption'] ?? null,
            'featured_image_credit' => $data['featured_image_credit'] ?? null,
            'meta_title' => $data['meta_title'] ?? null,
            'meta_description' => $data['meta_description'] ?? null,
            'canonical_url' => $data['canonical_url'] ?? null,
            'is_sponsored' => (bool) ($data['is_sponsored'] ?? false),
            'sponsor_name' => $data['sponsor_name'] ?? null,
            'categories_snapshot' => $categoriesSnapshot,
            'tags_snapshot' => $tagsSnapshot,
            'authors_snapshot' => $authorsSnapshot,
            'media_snapshot' => $mediaSnapshot,
            'locations_snapshot' => $locationsSnapshot,
        ];
    }

    /**
     * @param  array<string, mixed>  $node
     * @param  Collection<int, Media>  $mediaRecords
     * @param  Collection<int, ExternalVideo>  $videoRecords
     */
    private function assertEmbeddedSources(
        array $node,
        Collection $mediaRecords,
        Collection $videoRecords,
    ): void {
        $attributes = is_array($node['attrs'] ?? null) ? $node['attrs'] : [];

        if (($node['type'] ?? null) === 'image') {
            $mediaId = (int) ($attributes['mediaId'] ?? 0);
            $media = $mediaRecords->get($mediaId);

            if (! $media instanceof Media || ($attributes['src'] ?? null) !== $media->url) {
                throw ValidationException::withMessages([
                    'body' => 'লেখার ছবি মিডিয়া লাইব্রেরি থেকে নির্বাচন করুন।',
                ]);
            }
        }

        if (($node['type'] ?? null) === 'videoEmbed') {
            $videoId = (int) ($attributes['externalVideoId'] ?? 0);
            $video = $videoRecords->get($videoId);

            if (
                ! $video instanceof ExternalVideo
                || $video->provider->value !== ($attributes['provider'] ?? null)
                || $video->provider_video_id !== ($attributes['providerVideoId'] ?? null)
            ) {
                throw ValidationException::withMessages([
                    'body' => 'ভিডিওটি আগে অনুমোদিত এমবেড লিংক থেকে যোগ করুন।',
                ]);
            }
        }

        foreach ($node['content'] ?? [] as $child) {
            if (is_array($child)) {
                $this->assertEmbeddedSources($child, $mediaRecords, $videoRecords);
            }
        }
    }
}
