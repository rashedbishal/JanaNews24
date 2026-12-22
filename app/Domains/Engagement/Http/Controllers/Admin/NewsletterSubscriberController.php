<?php

namespace App\Domains\Engagement\Http\Controllers\Admin;

use App\Domains\Engagement\Models\NewsletterSubscriber;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class NewsletterSubscriberController
{
    public function index(Request $request): InertiaResponse
    {
        $filters = $this->validatedFilters($request);
        $status = (string) ($filters['status'] ?? 'all');
        $search = trim((string) ($filters['search'] ?? ''));
        $subscribers = $this->subscriberQuery($status, $search)
            ->select([
                'id',
                'email',
                'name',
                'is_active',
                'consented_at',
                'confirmed_at',
                'unsubscribed_at',
            ])
            ->latest('id')
            ->paginate(25)
            ->withQueryString()
            ->through(static fn (NewsletterSubscriber $subscriber): array => [
                'id' => (int) $subscriber->getKey(),
                'email' => $subscriber->email,
                'name' => $subscriber->name,
                'status' => $subscriber->unsubscribed_at !== null
                    ? 'unsubscribed'
                    : ($subscriber->is_active ? 'active' : 'pending'),
                'status_label' => $subscriber->unsubscribed_at !== null
                    ? __('admin.newsletter.status.unsubscribed')
                    : ($subscriber->is_active
                        ? __('admin.newsletter.status.active')
                        : __('admin.newsletter.status.pending')),
                'consented_at' => $subscriber->consented_at?->toIso8601String(),
                'confirmed_at' => $subscriber->confirmed_at?->toIso8601String(),
                'unsubscribed_at' => $subscriber->unsubscribed_at?->toIso8601String(),
            ]);

        return Inertia::render('admin/newsletter/index', [
            'subscribers' => $subscribers,
            'filters' => ['status' => $status, 'search' => $search],
        ]);
    }

    public function download(Request $request): StreamedResponse
    {
        $filters = $this->validatedFilters($request);
        $query = $this->subscriberQuery(
            (string) ($filters['status'] ?? 'all'),
            trim((string) ($filters['search'] ?? '')),
        )->select([
            'email',
            'name',
            'is_active',
            'consented_at',
            'confirmed_at',
            'unsubscribed_at',
        ])->orderBy('id');

        return response()->streamDownload(static function () use ($query): void {
            $stream = fopen('php://output', 'wb');
            if ($stream === false) {
                throw new \RuntimeException('Unable to open the CSV output stream.');
            }

            fwrite($stream, "\xEF\xBB\xBF");
            fputcsv($stream, ['email', 'name', 'status', 'consented_at', 'confirmed_at', 'unsubscribed_at'], ',', '"', '\\');

            foreach ($query->cursor() as $subscriber) {
                $status = $subscriber->unsubscribed_at !== null
                    ? 'unsubscribed'
                    : ($subscriber->is_active ? 'active' : 'pending');
                fputcsv($stream, [
                    self::csvValue($subscriber->email),
                    self::csvValue($subscriber->name),
                    $status,
                    $subscriber->consented_at?->toIso8601String(),
                    $subscriber->confirmed_at?->toIso8601String(),
                    $subscriber->unsubscribed_at?->toIso8601String(),
                ], ',', '"', '\\');
            }

            fclose($stream);
        }, 'newsletter-subscribers.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @return array{status?: string, search?: string}
     */
    private function validatedFilters(Request $request): array
    {
        return $request->validate([
            'status' => ['nullable', 'string', Rule::in(['all', 'active', 'pending', 'unsubscribed'])],
            'search' => ['nullable', 'string', 'max:100'],
        ]);
    }

    /**
     * @return Builder<NewsletterSubscriber>
     */
    private function subscriberQuery(string $status, string $search): Builder
    {
        return NewsletterSubscriber::query()
            ->when($status === 'active', static fn (Builder $query): Builder => $query
                ->where('is_active', true)
                ->whereNull('unsubscribed_at'))
            ->when($status === 'pending', static fn (Builder $query): Builder => $query
                ->where('is_active', false)
                ->whereNull('unsubscribed_at'))
            ->when($status === 'unsubscribed', static fn (Builder $query): Builder => $query
                ->whereNotNull('unsubscribed_at'))
            ->when($search !== '', static fn (Builder $query): Builder => $query
                ->where(static fn (Builder $query): Builder => $query
                    ->where('email', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%")));
    }

    private static function csvValue(?string $value): string
    {
        if ($value === '') {
            return '';
        }

        $firstCharacter = ltrim($value, " \t\n\r\0\x0B")[0] ?? '';

        return in_array($firstCharacter, ['=', '+', '-', '@'], true)
            ? "'".$value
            : $value;
    }
}
