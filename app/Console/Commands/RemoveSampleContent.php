<?php

namespace App\Console\Commands;

use Database\Seeders\SampleContentSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class RemoveSampleContent extends Command
{
    protected $signature = 'sample-content:remove {--force : Do not ask for confirmation}';

    protected $description = 'Remove everything that SampleContentSeeder created, and restore the settings it changed';

    public function handle(): int
    {
        $raw = DB::table('site_settings')->where('setting_key', SampleContentSeeder::MANIFEST_KEY)->value('setting_value');

        if (! is_string($raw)) {
            $this->info('No sample content is installed.');

            return self::SUCCESS;
        }

        /** @var array{created?: array<string, list<int>>, settings_before?: array<string, string|null>} $manifest */
        $manifest = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        $created = $manifest['created'] ?? [];

        $this->line(sprintf(
            'This deletes %d sample articles, %d pictures, %d sample readers and everything else the sample seeder added.',
            count($created['articles'] ?? []),
            count($created['media'] ?? []),
            count($created['readers'] ?? []),
        ));

        if (! $this->option('force') && ! $this->confirm('Delete the sample content now?')) {
            $this->warn('Nothing was deleted.');

            return self::FAILURE;
        }

        DB::transaction(function () use ($created, $manifest): void {
            $this->deleteRows($created);
            $this->restoreSettings($manifest['settings_before'] ?? []);
            DB::table('site_settings')->where('setting_key', SampleContentSeeder::MANIFEST_KEY)->delete();
        });

        Storage::disk('media')->deleteDirectory(SampleContentSeeder::MEDIA_DIRECTORY);
        Artisan::call('cache:clear');

        $this->info('Sample content removed. Check robots.txt rules under Settings before you launch.');

        return self::SUCCESS;
    }

    /** @param array<string, list<int>> $created */
    private function deleteRows(array $created): void
    {
        $ids = static fn (string $table): array => array_map('intval', $created[$table] ?? []);
        $delete = static function (string $table, string $column, array $values): void {
            foreach (array_chunk($values, 500) as $chunk) {
                DB::table($table)->whereIn($column, $chunk)->delete();
            }
        };

        $delete('homepage_items', 'id', $ids('homepage_items'));
        $delete('breaking_news', 'id', $ids('breaking_news'));
        $delete('notice_strips', 'id', $ids('notice_strips'));
        $delete('gallery_items', 'gallery_id', $ids('galleries'));
        $delete('galleries', 'id', $ids('galleries'));
        $delete('ad_placements', 'id', $ids('ad_placements'));
        $delete('advertisements', 'id', $ids('advertisements'));
        $delete('ad_campaigns', 'id', $ids('ad_campaigns'));

        // Replies first: a comment cannot be deleted while a reply still points at it.
        foreach (array_chunk($ids('articles'), 500) as $chunk) {
            DB::table('comments')->whereIn('article_id', $chunk)->whereNotNull('parent_id')->delete();
        }

        foreach (Schema::getTables(DB::getDatabaseName()) as $table) {
            $name = $table['name'];

            if ($name !== 'articles' && Schema::hasColumn($name, 'article_id')) {
                $delete($name, 'article_id', $ids('articles'));
            }
        }

        $delete('bookmarks', 'reader_id', $ids('readers'));
        $delete('articles', 'id', $ids('articles'));
        $delete('contributors', 'id', $ids('contributors'));
        $delete('tags', 'id', $ids('tags'));
        $delete('external_videos', 'id', $ids('external_videos'));
        $delete('readers', 'id', $ids('readers'));
        $delete('newsletter_subscribers', 'id', $ids('newsletter_subscribers'));

        foreach (array_chunk($ids('category_images'), 500) as $chunk) {
            DB::table('categories')->whereIn('id', $chunk)->update(['image_media_id' => null]);
        }

        $delete('categories', 'id', $ids('categories'));
        $delete('media', 'id', $ids('media'));
    }

    /** @param array<string, string|null> $before */
    private function restoreSettings(array $before): void
    {
        foreach ($before as $key => $value) {
            if ($value === null) {
                DB::table('site_settings')->where('setting_key', $key)->delete();

                continue;
            }

            DB::table('site_settings')->updateOrInsert(['setting_key' => $key], ['setting_value' => $value, 'updated_at' => now()]);
        }
    }
}
