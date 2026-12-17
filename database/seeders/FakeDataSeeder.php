<?php

namespace Database\Seeders;

use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertisement;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Jobs\GenerateImageVariants;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use App\Domains\Readers\Models\Reader;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use App\Support\TipTap\TipTapPlainText;
use App\Support\TipTap\TipTapSchema;
use GdImage;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use LogicException;

/**
 * Bulk fake content for frontend testing. Local only, run explicitly:
 *
 *     php artisan db:seed --class=FakeDataSeeder
 *
 * Every person, event and advertiser here is invented. Article slugs start with
 * "fake-" and media is stored under the "fake/" directory of the media disk.
 */
class FakeDataSeeder extends Seeder
{
    private const FONTS = [
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        'C:\\Windows\\Fonts\\arial.ttf',
    ];

    private const PLACES = ['নদীপুর', 'শ্যামলগঞ্জ', 'কাশবনহাট', 'রূপনগর', 'মেঘনাতলা', 'সবুজবাগ', 'পলাশডাঙ্গা', 'হিজলতলী'];

    private const HEADLINES = [
        'bangladesh' => ['%sে নতুন সেতু চালু, যাতায়াতে স্বস্তি', '%sের বাজারে বেড়েছে শীতের সবজির সরবরাহ', '%sে জলাবদ্ধতা নিরসনে নতুন প্রকল্প', 'ঘন কুয়াশায় %sে ফেরি চলাচল ব্যাহত'],
        'saradesh' => ['%sে কৃষকদের মাঝে বীজ বিতরণ', '%sের গ্রামে পৌঁছাল সুপেয় পানি', '%sে তিন দিনের লোকজ মেলা শুরু'],
        'politics' => ['%sে নাগরিক সংলাপে অংশ নিলেন বিভিন্ন দলের প্রতিনিধি', 'স্থানীয় নির্বাচন ঘিরে %sে প্রস্তুতি শুরু', 'ইশতেহারে কর্মসংস্থানকে অগ্রাধিকার দেওয়ার আহ্বান'],
        'international' => ['জলবায়ু সম্মেলনে নতুন তহবিল নিয়ে আলোচনা', 'সমুদ্রপথে পণ্য পরিবহনে নতুন চুক্তির প্রস্তাব', 'মহাকাশ গবেষণায় যৌথ কর্মসূচির ঘোষণা'],
        'economy' => ['ক্ষুদ্র উদ্যোক্তাদের জন্য সহজ শর্তে ঋণ', 'রপ্তানি আয়ে ইতিবাচক ধারা, আশাবাদী ব্যবসায়ীরা', '%sে গড়ে উঠছে নতুন শিল্পাঞ্চল'],
        'sports' => ['শেষ ওভারের রোমাঞ্চে জিতল %s একাদশ', 'জোড়া গোলে ফাইনালে %s ক্লাব', 'জাতীয় সাঁতারে তিনটি নতুন রেকর্ড'],
        'entertainment' => ['মুক্তি পেল নতুন চলচ্চিত্র “নীল জোনাকি”', '%sে জমে উঠল নাট্যোৎসব', 'নতুন গানের অ্যালবাম নিয়ে ফিরছে “ভোরের তরী”'],
        'technology' => ['বাংলা ভাষার জন্য নতুন কৃত্রিম বুদ্ধিমত্তা টুল', '%sের শিক্ষার্থীদের তৈরি রোবট পেল পুরস্কার', 'স্মার্টফোনের ব্যাটারি ভালো রাখার পাঁচ উপায়'],
        'education' => ['%sের বিদ্যালয়ে চালু হলো ডিজিটাল পাঠাগার', 'বার্ষিক পরীক্ষার ফল প্রকাশ, উচ্ছ্বাসে শিক্ষার্থীরা', 'বিজ্ঞান মেলায় খুদে উদ্ভাবকদের চমক'],
        'health' => ['শীতে শিশুদের যত্নে চিকিৎসকদের পরামর্শ', '%sে বিনামূল্যে চক্ষুসেবা ক্যাম্প', 'প্রতিদিন হাঁটলে যেসব উপকার পাওয়া যায়'],
        'lifestyle' => ['ঘরেই তৈরি করুন শীতের পিঠা', 'ছুটিতে ঘুরে আসতে পারেন %s থেকে', 'ছোট বারান্দায় সবুজ বাগান সাজাবেন যেভাবে'],
        'opinion' => ['নদী বাঁচলে তবেই বাঁচবে জনপদ', 'আমাদের পাঠাভ্যাস কোথায় হারাল', 'যানজট কমাতে চাই সমন্বিত পরিকল্পনা'],
        'special-report' => ['বদলে যাওয়া %s: এক দশকের গল্প', 'হারিয়ে যেতে বসেছে তাঁতপল্লির ঐতিহ্য', 'চরের মানুষের জীবনযুদ্ধ: সরেজমিন প্রতিবেদন'],
    ];

    private const SENTENCES = [
        'স্থানীয় বাসিন্দারা জানান, দীর্ঘদিনের প্রত্যাশার পর এই উদ্যোগ বাস্তবায়িত হতে যাচ্ছে।',
        'সংশ্লিষ্ট কর্মকর্তারা বলছেন, কাজের অগ্রগতি নিয়মিত পর্যবেক্ষণ করা হচ্ছে।',
        'এলাকার ব্যবসায়ীরা আশা করছেন, এতে অর্থনীতিতে নতুন গতি আসবে।',
        'তবে কেউ কেউ রক্ষণাবেক্ষণ নিয়ে উদ্বেগ প্রকাশ করেছেন।',
        'বিশেষজ্ঞদের মতে, পরিকল্পিত ব্যবস্থাপনা ছাড়া দীর্ঘমেয়াদে সুফল পাওয়া কঠিন।',
        'আয়োজকেরা জানিয়েছেন, আগামী মাসে কর্মসূচির পরিধি আরও বাড়ানো হবে।',
        'সকাল থেকেই সেখানে নানা বয়সী মানুষের ভিড় দেখা যায়।',
        'একজন অংশগ্রহণকারী বলেন, এমন আয়োজন আরও বেশি হওয়া দরকার।',
        'প্রাথমিক হিসাবে কয়েক হাজার পরিবার এর আওতায় আসবে।',
        'বিষয়টি নিয়ে জনমনে ইতিবাচক সাড়া পড়েছে।',
    ];

    private int $imageCounter = 0;

    private ?int $userId = null;

    public function run(): void
    {
        if (! app()->isLocal()) {
            throw new LogicException('FakeDataSeeder may only be run in the local environment.');
        }

        if (Article::withTrashed()->where('slug', 'like', 'fake-%')->exists()) {
            $this->command->warn('Fake data already exists; nothing was added.');

            return;
        }

        mt_srand(2412);

        DB::transaction(function (): void {
            $this->userId = (int) (User::query()->where('email', 'admin@jananews.test')->value('id')
                ?? User::query()->value('id')
                ?? User::factory()->create(['email' => 'admin@example.com'])->getKey());

            $photos = [];
            for ($i = 0; $i < 48; $i++) {
                $photos[] = $this->image('scene', 1600, 900);
            }

            $categories = $this->categories($photos);
            $contributors = $this->contributors();
            $tags = $this->tags();
            $videos = $this->videos();
            $readers = $this->readers();
            $articles = $this->articles($categories, $contributors, $tags, $photos, $videos);

            $this->homepage($articles);
            $this->breakingAndNotices($articles);
            $this->galleries($photos);
            $this->engagement($articles, $readers);
            $this->analytics($articles);
            $this->advertising();
            $this->siteSettings();
        });

        $this->command->call('cache:clear');
    }

    /**
     * @param  list<Media>  $photos
     * @return array<string, array{id: int, ids: list<int>}>
     */
    private function categories(array $photos): array
    {
        $children = [
            'bangladesh' => [['রাজধানী', 'fake-capital'], ['অপরাধ', 'fake-crime']],
            'sports' => [['ক্রিকেট', 'fake-cricket'], ['ফুটবল', 'fake-football']],
            'technology' => [['গ্যাজেট', 'fake-gadgets']],
        ];
        $result = [];

        foreach (array_keys(self::HEADLINES) as $index => $slug) {
            $category = Category::query()->where('slug', $slug)->firstOrFail();

            if ($category->image_media_id === null) {
                $category->forceFill(['image_media_id' => $photos[$index]->getKey()])->save();
            }

            $ids = [(int) $category->getKey()];

            foreach ($children[$slug] ?? [] as $order => [$name, $childSlug]) {
                $ids[] = (int) Category::query()->updateOrCreate(['slug' => $childSlug], [
                    'parent_id' => $category->getKey(),
                    'name' => $name,
                    'kind' => 'editorial',
                    'show_in_menu' => true,
                    'display_order' => $order + 1,
                    'is_active' => true,
                ])->getKey();
            }

            $result[$slug] = ['id' => (int) $category->getKey(), 'ids' => $ids];
        }

        return $result;
    }

    /** @return list<Contributor> */
    private function contributors(): array
    {
        $people = [
            ['অর্ণব হালদার', 'staff_reporter', 'নিজস্ব প্রতিবেদক'],
            ['মৃত্তিকা সেন', 'staff_reporter', 'জ্যেষ্ঠ প্রতিবেদক'],
            ['তানভীর রূপক', 'district_correspondent', 'জেলা প্রতিনিধি'],
            ['নওশীন বকুল', 'district_correspondent', 'জেলা প্রতিনিধি'],
            ['ড. সাগর মল্লিক', 'columnist', 'কলাম লেখক'],
            ['ইরা চৌধুরী', 'guest_writer', 'অতিথি লেখক'],
            ['রাতুল আকাশ', 'photographer', 'আলোকচিত্রী'],
            ['নমুনা সংবাদ সংস্থা', 'agency', 'সংবাদ সংস্থা'],
        ];

        return array_map(function (array $person, int $index): Contributor {
            return Contributor::query()->create([
                'name' => $person[0],
                'name_en' => 'Sample Contributor '.($index + 1),
                'slug' => 'fake-contributor-'.($index + 1),
                'designation' => $person[2],
                'bio' => $this->paragraph(3),
                'profile_media_id' => $this->image('portrait', 800, 800)->getKey(),
                'contributor_type' => $person[1],
                'is_active' => true,
            ]);
        }, $people, array_keys($people));
    }

    /** @return list<int> */
    private function tags(): array
    {
        $names = ['নদী', 'কৃষি', 'শীত', 'উন্নয়ন', 'শিক্ষার্থী', 'পরিবেশ', 'উৎসব', 'যোগাযোগ', 'উদ্ভাবন', 'স্বাস্থ্যসেবা', 'বাজার', 'খেলোয়াড়'];

        return array_map(
            fn (string $name, int $index): int => (int) Tag::query()
                ->firstOrCreate(['slug' => 'fake-tag-'.($index + 1)], ['name' => $name])
                ->getKey(),
            $names,
            array_keys($names),
        );
    }

    /** @return list<ExternalVideo> */
    private function videos(): array
    {
        // Openly licensed Blender Foundation films, so the embeds actually play.
        $ids = [
            'aqz-KE-bpKQ' => 'Big Buck Bunny',
            'eRsGyueVLvQ' => 'Sintel',
            'R6MlUcmOul8' => 'Tears of Steel',
            'TLkA0RELQ1g' => 'Elephants Dream',
            'Z4C82eyhwgU' => 'Caminandes 2',
        ];
        $videos = [];

        foreach ($ids as $id => $title) {
            $videos[] = ExternalVideo::query()->firstOrCreate(
                ['provider' => 'youtube', 'provider_video_id' => $id],
                [
                    'original_url' => "https://www.youtube.com/watch?v={$id}",
                    'embed_url' => "https://www.youtube-nocookie.com/embed/{$id}",
                    'title' => "নমুনা ভিডিও: {$title}",
                    'description' => $this->paragraph(2),
                    'thumbnail_media_id' => $this->image('scene', 1280, 720)->getKey(),
                    'duration_seconds' => mt_rand(60, 700),
                    'caption' => 'পরীক্ষামূলক ভিডিও',
                    'credit' => 'Blender Foundation (CC BY)',
                    'created_by' => $this->userId,
                ],
            );
        }

        return $videos;
    }

    /** @return list<Reader> */
    private function readers(): array
    {
        $names = ['রিমি', 'সাদিক', 'তৃষা', 'ফাহিম', 'মিতু', 'অয়ন'];

        return array_map(function (string $name, int $index): Reader {
            return Reader::query()->firstOrCreate(
                ['email' => 'reader'.($index + 1).'@example.com'],
                [
                    'name' => "পাঠক {$name}",
                    'password_hash' => bcrypt('password'),
                    'avatar_media_id' => $this->image('portrait', 400, 400)->getKey(),
                    'is_active' => true,
                    'email_verified_at' => now(),
                ],
            );
        }, $names, array_keys($names));
    }

    /**
     * @param  array<string, array{id: int, ids: list<int>}>  $categories
     * @param  list<Contributor>  $contributors
     * @param  list<int>  $tags
     * @param  list<Media>  $photos
     * @param  list<ExternalVideo>  $videos
     * @return list<Article> published articles, newest first
     */
    private function articles(array $categories, array $contributors, array $tags, array $photos, array $videos): array
    {
        $plan = [];

        foreach ($categories as $slug => $category) {
            for ($i = 0; $i < 12; $i++) {
                $plan[] = [$slug, $category, $i];
            }
        }

        // Mix categories so that publish dates are interleaved.
        usort($plan, fn (array $a, array $b): int => [$a[2], $a[0]] <=> [$b[2], $b[0]]);

        $divisions = DB::table('divisions')->pluck('id')->all();
        $districts = DB::table('districts')->get(['id', 'division_id'])->all();
        $published = [];
        $publishedAt = now()->subMinutes(5);

        foreach ($plan as $n => [$slug, $category, $i]) {
            $number = $n + 1;
            $templates = self::HEADLINES[$slug];
            $title = sprintf($templates[$i % count($templates)], self::PLACES[($i + $n) % count(self::PLACES)]);

            if ($i >= count($templates)) {
                $title .= ['', ': যা জানা গেল', ' — বিস্তারিত', ': অপেক্ষায় হাজারো মানুষ'][intdiv($i, count($templates)) % 4];
            }

            // A few headlines at the 120-character limit to stress-test card layouts.
            if ($number % 23 === 0) {
                $title .= ', সংশ্লিষ্টরা বলছেন পরিকল্পনা অনুযায়ী কাজ শেষ হলে পুরো অঞ্চলের চিত্র বদলে যাবে';
            }

            $title = rtrim(mb_substr($title, 0, 120), ' ,:—');

            $status = match (true) {
                $number % 29 === 0 => 'scheduled',
                $number % 31 === 0 => 'archived',
                default => 'published',
            };
            $photo = $number % 17 === 0 ? null : $photos[$n % count($photos)];
            $video = $number % 9 === 0 ? $videos[intdiv($number, 9) % count($videos)] : null;
            $body = $this->body($photos[($n + 7) % count($photos)], $video, $published[0] ?? null);
            $date = $status === 'scheduled' ? null : $publishedAt->copy();
            $publishedAt->subMinutes(mt_rand(20, 420));
            $categoryId = $category['ids'][$i % count($category['ids'])];

            $article = Article::query()->create([
                'author_id' => $this->userId,
                'category_id' => $categoryId,
                'title' => $title,
                'slug' => "fake-{$slug}-{$number}",
                'subtitle' => $number % 4 === 0 ? $this->paragraph(1) : null,
                'summary' => $number % 13 === 0 ? null : $this->paragraph(2),
                'body' => $body,
                'body_plain_text' => TipTapPlainText::extract($body),
                'featured_media_id' => $photo?->getKey(),
                'featured_image_caption' => $photo === null ? null : 'প্রতীকী ছবি',
                'featured_image_credit' => $photo === null ? null : 'নমুনা আলোকচিত্রী',
                'is_sponsored' => $number % 19 === 0,
                'sponsor_name' => $number % 19 === 0 ? 'নমুনা প্রতিষ্ঠান' : null,
                'status' => $status,
                'priority' => $number % 11 === 0 ? 1 : 0,
                'is_featured' => $number % 10 === 0,
                'allow_comments' => true,
                'published_at' => $date,
                'go_live_at' => $status === 'scheduled' ? now()->addDays(mt_rand(30, 60)) : null,
            ]);
            $id = (int) $article->getKey();

            if ($date !== null) {
                $article->timestamps = false;
                $article->forceFill(['created_at' => $date, 'updated_at' => $date])->save();
            }

            $rows = [['article_id' => $id, 'category_id' => $categoryId, 'is_primary' => true]];
            if ($categoryId !== $category['id']) {
                $rows[] = ['article_id' => $id, 'category_id' => $category['id'], 'is_primary' => false];
            }
            DB::table('article_categories')->insert($rows);

            $article->tags()->attach([$tags[$n % 12], $tags[($n + 5) % 12]]);
            $article->authors()->attach($contributors[$n % count($contributors)]->getKey(), ['author_order' => 1]);
            if ($number % 8 === 0) {
                $article->authors()->attach($contributors[($n + 3) % count($contributors)]->getKey(), ['author_order' => 2]);
            }

            if ($video !== null) {
                DB::table('article_media')->insert(['article_id' => $id, 'external_video_id' => $video->getKey(), 'display_order' => 0]);
            }

            $district = $districts[$n % max(1, count($districts))] ?? null;
            if ($district !== null || $divisions !== []) {
                DB::table('article_locations')->insert([
                    'article_id' => $id,
                    'division_id' => $district->division_id ?? $divisions[0],
                    'district_id' => $district->id ?? null,
                ]);
            }

            if ($number % 21 === 0) {
                DB::table('corrections')->insert([
                    'article_id' => $id,
                    'corrected_by' => $this->userId,
                    'correction_note' => 'আগের সংস্করণে একটি সংখ্যা ভুল ছিল। তা সংশোধন করা হয়েছে।',
                    'is_public' => true,
                ]);
            }

            if ($status === 'published') {
                $published[] = $article;
            }
        }

        return $published;
    }

    /** @return array<string, mixed> */
    private function body(Media $photo, ?ExternalVideo $video, ?Article $related): array
    {
        $text = fn (string $value, array $marks = []): array => array_filter(['type' => 'text', 'text' => $value, 'marks' => $marks]);
        $paragraph = fn (int $count): array => ['type' => 'paragraph', 'content' => [$text($this->paragraph($count))]];
        $item = fn (): array => ['type' => 'listItem', 'content' => [$paragraph(1)]];

        $content = [
            $paragraph(3),
            ['type' => 'paragraph', 'content' => [
                $text('গুরুত্বপূর্ণ তথ্য: ', [['type' => 'bold']]),
                $text($this->paragraph(2).' '),
                $text('বিস্তারিত দেখুন', [['type' => 'link', 'attrs' => ['href' => 'https://example.com']]]),
            ]],
            $paragraph(4),
            ['type' => 'image', 'attrs' => [
                'mediaId' => (int) $photo->getKey(),
                'src' => $photo->url,
                'alt' => $photo->alt_text,
                'caption' => 'ঘটনাস্থলের প্রতীকী ছবি',
                'credit' => 'নমুনা আলোকচিত্রী',
            ]],
            ['type' => 'heading', 'attrs' => ['level' => 2], 'content' => [$text('স্থানীয়দের প্রতিক্রিয়া')]],
            $paragraph(3),
            ['type' => 'blockquote', 'content' => [['type' => 'paragraph', 'content' => [
                $text('“'.$this->paragraph(1).'”', [['type' => 'italic']]),
            ]]]],
            ['type' => 'heading', 'attrs' => ['level' => 3], 'content' => [$text('এক নজরে')]],
            ['type' => 'bulletList', 'content' => [$item(), $item(), $item()]],
            $paragraph(4),
        ];

        if ($video !== null) {
            $content[] = ['type' => 'videoEmbed', 'attrs' => [
                'externalVideoId' => (int) $video->getKey(),
                'provider' => 'youtube',
                'providerVideoId' => $video->provider_video_id,
                'caption' => $video->title,
            ]];
        }

        if ($related !== null) {
            $content[] = ['type' => 'relatedLink', 'attrs' => ['articleId' => (int) $related->getKey(), 'title' => $related->title]];
        }

        $document = ['type' => 'doc', 'content' => $content];
        app(TipTapSchema::class)->validate($document);

        return $document;
    }

    /** @param list<Article> $articles */
    private function homepage(array $articles): void
    {
        $withImages = array_values(array_filter($articles, fn (Article $a): bool => $a->featured_media_id !== null));

        foreach (['lead-news' => array_slice($withImages, 0, 1), 'important-today' => array_slice($withImages, 1, 6)] as $slug => $picks) {
            $sectionId = DB::table('homepage_sections')->where('slug', $slug)->value('id');

            if ($sectionId === null || DB::table('homepage_items')->where('section_id', $sectionId)->exists()) {
                continue;
            }

            foreach ($picks as $order => $article) {
                DB::table('homepage_items')->insert([
                    'section_id' => $sectionId,
                    'article_id' => $article->getKey(),
                    'display_order' => $order + 1,
                    'is_featured' => $order === 0,
                    'added_by' => $this->userId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    /** @param list<Article> $articles */
    private function breakingAndNotices(array $articles): void
    {
        foreach (array_slice($articles, 0, 5) as $order => $article) {
            DB::table('breaking_news')->insert([
                'article_id' => $article->getKey(),
                'display_order' => $order + 1,
                'is_active' => true,
                'created_by' => $this->userId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $notices = [
            'নমুনা নোটিশ: শুক্রবার রাত ১২টা থেকে ২টা পর্যন্ত সার্ভার রক্ষণাবেক্ষণ চলবে।',
            'নমুনা নোটিশ: আমাদের নিউজলেটারে সাবস্ক্রাইব করুন, প্রতিদিন সকালে পান বাছাই করা খবর।',
        ];

        foreach ($notices as $order => $message) {
            DB::table('notice_strips')->insert([
                'message_json' => json_encode(['type' => 'doc', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => $message]]]]], JSON_UNESCAPED_UNICODE),
                'plain_text' => $message,
                'speed' => 'normal',
                'is_active' => true,
                'display_order' => $order + 10,
                'created_by' => $this->userId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    /** @param  list<Media>  $photos */
    private function galleries(array $photos): void
    {
        $titles = ['নদীপাড়ের জীবন', 'শীতের সকাল', 'গ্রামীণ মেলার রং', 'শহরের রাত', 'সবুজ পাহাড়', 'বিজয়ের উৎসব'];

        foreach ($titles as $index => $title) {
            $items = array_slice($photos, $index * 7, 6 + ($index % 3));
            $galleryId = DB::table('galleries')->insertGetId([
                'title' => $title,
                'slug' => 'fake-gallery-'.($index + 1),
                'description' => $this->paragraph(2),
                'cover_media_id' => $items[0]->getKey(),
                'created_by' => $this->userId,
                'status' => 'published',
                'published_at' => now()->subDays($index),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            foreach ($items as $order => $photo) {
                DB::table('gallery_items')->insert([
                    'gallery_id' => $galleryId,
                    'media_id' => $photo->getKey(),
                    'caption' => $this->paragraph(1),
                    'display_order' => $order + 1,
                ]);
            }
        }
    }

    /**
     * @param  list<Article>  $articles
     * @param  list<Reader>  $readers
     */
    private function engagement(array $articles, array $readers): void
    {
        $statuses = ['approved', 'approved', 'approved', 'approved', 'pending', 'rejected', 'spam', 'hidden'];

        foreach (array_slice($articles, 0, 40) as $n => $article) {
            $count = $n < 5 ? 8 : $n % 4;
            $parentId = null;

            for ($i = 0; $i < $count; $i++) {
                $reader = $i % 3 === 2 ? null : $readers[($n + $i) % count($readers)];
                $status = $statuses[($n + $i) % count($statuses)];
                $date = now()->subMinutes(mt_rand(1, 4000));
                $id = DB::table('comments')->insertGetId([
                    'article_id' => $article->getKey(),
                    'parent_id' => $i === 1 ? $parentId : null,
                    'reader_id' => $reader?->getKey(),
                    'guest_name' => $reader === null ? 'অতিথি পাঠক' : null,
                    'guest_email' => $reader === null ? 'guest@example.com' : null,
                    'body' => $this->paragraph(1 + $i % 3),
                    'status' => $status,
                    'created_at' => $date,
                    'updated_at' => $date,
                ]);
                $parentId = $i === 0 && $status === 'approved' ? $id : $parentId;
            }
        }

        foreach ($readers as $n => $reader) {
            foreach (array_slice($articles, $n * 3, 7) as $article) {
                DB::table('bookmarks')->insert(['reader_id' => $reader->getKey(), 'article_id' => $article->getKey()]);
            }
        }

        for ($i = 1; $i <= 30; $i++) {
            DB::table('newsletter_subscribers')->insertOrIgnore([
                'email' => "subscriber{$i}@example.com",
                'name' => "নমুনা গ্রাহক {$i}",
                'is_active' => $i % 5 !== 0,
                'unsubscribe_token' => Str::random(64),
                'consented_at' => now()->subDays($i),
                'confirmed_at' => $i % 5 === 0 ? null : now()->subDays($i),
                'created_at' => now()->subDays($i),
                'updated_at' => now()->subDays($i),
            ]);
        }
    }

    /** @param list<Article> $articles */
    private function analytics(array $articles): void
    {
        $daily = [];
        $views = [];

        foreach ($articles as $n => $article) {
            for ($day = 0; $day < 30; $day++) {
                if ($article->published_at->gt(now()->subDays($day)->endOfDay())) {
                    break;
                }

                $count = mt_rand(5, 400) + ($n < 8 ? 800 : 0);
                $daily[] = [
                    'article_id' => $article->getKey(),
                    'date' => now()->subDays($day)->toDateString(),
                    'views' => $count,
                    'unique_visitors' => (int) ($count * 0.7),
                ];
            }

            for ($i = 0; $i < mt_rand(2, 20); $i++) {
                $views[] = [
                    'article_id' => $article->getKey(),
                    'viewed_at' => now()->subMinutes(mt_rand(1, 2800)),
                    'visitor_hash' => hash('sha256', "fake-{$n}-{$i}"),
                    'referrer_domain' => [null, 'google.com', 'facebook.com', 'youtube.com'][mt_rand(0, 3)],
                    'device_type' => ['mobile', 'desktop', 'tablet'][mt_rand(0, 2)],
                ];
            }
        }

        foreach (array_chunk($daily, 500) as $chunk) {
            DB::table('article_view_daily')->insertOrIgnore($chunk);
        }

        foreach (array_chunk($views, 500) as $chunk) {
            DB::table('article_views')->insert($chunk);
        }
    }

    private function advertising(): void
    {
        $campaignId = DB::table('ad_campaigns')->insertGetId([
            'name' => 'নমুনা শীতকালীন প্রচারণা',
            'advertiser_name' => 'নমুনা বিজ্ঞাপনদাতা',
            'start_at' => now()->subMonth(),
            'end_at' => now()->addMonths(6),
            'status' => 'active',
            'budget_bdt' => 150000,
            'created_by' => $this->userId,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        foreach (config('ads.placements') as $key => $placement) {
            $media = $this->image('ad', $placement['width'], $placement['height']);
            $ad = Advertisement::query()->create([
                'campaign_id' => $campaignId,
                'title' => "নমুনা বিজ্ঞাপন: {$placement['label']}",
                'ad_type' => 'image_banner',
                'media_id' => $media->getKey(),
                'target_url' => 'https://example.com/ad',
                'status' => 'active',
            ]);
            AdPlacement::query()->create([
                'advertisement_id' => $ad->getKey(),
                'placement_key' => $key,
                'page_type' => 'all',
                'is_active' => true,
            ]);
        }
    }

    /** Fills only settings that are still empty. */
    private function siteSettings(): void
    {
        $settings = [
            'site.tagline' => 'জনগণের খবর, সবার আগে',
            'contact' => ['address' => '১২৩ নমুনা সড়ক, ঢাকা ১০০০', 'phone' => '+880 1000-000000', 'email' => 'news@example.com'],
            'social' => ['facebook' => 'https://facebook.com/example', 'youtube' => 'https://youtube.com/@example', 'x' => 'https://x.com/example'],
            'seo.default_meta_description' => 'JanaNews24 — পরীক্ষামূলক নমুনা সংবাদ পোর্টাল।',
        ];

        foreach (['about' => 'আমাদের সম্পর্কে', 'privacy_policy' => 'গোপনীয়তা নীতি', 'editorial_policy' => 'সম্পাদকীয় নীতি', 'contact' => 'যোগাযোগ'] as $page => $title) {
            $settings["pages.{$page}"] = ['title' => $title, 'body' => implode("\n\n", [$this->paragraph(4), $this->paragraph(4), $this->paragraph(3)])];
        }

        foreach ($settings as $key => $value) {
            $current = json_decode((string) DB::table('site_settings')->where('setting_key', $key)->value('setting_value'), true);
            $isEmpty = is_array($current) ? implode('', $current) === '' : ($current === null || $current === '');

            if ($isEmpty) {
                DB::table('site_settings')->updateOrInsert(
                    ['setting_key' => $key],
                    ['setting_value' => json_encode($value, JSON_UNESCAPED_UNICODE), 'updated_at' => now()],
                );
            }
        }
    }

    private function paragraph(int $sentences): string
    {
        $picked = [];
        $start = mt_rand(0, count(self::SENTENCES) - 1);

        for ($i = 0; $i < $sentences; $i++) {
            $picked[] = self::SENTENCES[($start + $i) % count(self::SENTENCES)];
        }

        return implode(' ', $picked);
    }

    /** Draws a placeholder picture, stores it on the media disk and creates its variants. */
    private function image(string $kind, int $width, int $height): Media
    {
        $number = ++$this->imageCounter;
        if ($width < 1 || $height < 1) {
            throw new LogicException('Picture sizes must be positive.');
        }

        $canvas = imagecreatetruecolor($width, $height);

        if ($canvas === false) {
            throw new LogicException('Could not create a picture canvas.');
        }

        $hue = ($number * 47) % 360;

        for ($y = 0; $y < $height; $y++) {
            imageline($canvas, 0, $y, $width, $y, $this->color($canvas, $hue, 0.55, 0.75 - 0.35 * $y / $height));
        }

        if ($kind === 'scene') {
            imagefilledellipse($canvas, mt_rand(150, $width - 150), (int) ($height * 0.28), (int) ($height * 0.22), (int) ($height * 0.22), $this->color($canvas, 48, 0.9, 0.75));

            for ($layer = 0; $layer < 3; $layer++) {
                $points = [0, $height];
                for ($x = 0; $x <= $width; $x += (int) ($width / 8)) {
                    array_push($points, $x, (int) ($height * (0.5 + 0.15 * $layer)) + mt_rand(-80, 60));
                }
                array_push($points, $width, $height);
                imagefilledpolygon($canvas, $points, $this->color($canvas, ($hue + 110) % 360, 0.45, 0.42 - 0.11 * $layer));
            }
        } elseif ($kind === 'portrait') {
            $light = $this->color($canvas, ($hue + 180) % 360, 0.35, 0.85);
            imagefilledellipse($canvas, intdiv($width, 2), (int) ($height * 0.38), (int) ($width * 0.38), (int) ($height * 0.42), $light);
            imagefilledellipse($canvas, intdiv($width, 2), $height, (int) ($width * 0.8), (int) ($height * 0.75), $light);
        }

        if ($kind !== 'portrait') {
            $label = $kind === 'ad' ? "SAMPLE AD {$width}x{$height}" : "SAMPLE {$number}";
            $size = max(10, min($height * ($kind === 'ad' ? 0.22 : 0.05), $width * 0.05));
            $font = $this->fontPath();
            $box = imagettfbbox($size, 0, $font, $label);

            if ($box === false) {
                throw new LogicException('Could not measure the picture label.');
            }

            $x = $kind === 'ad' ? (int) (($width - $box[2]) / 2) : 30;
            $y = $kind === 'ad' ? (int) (($height + $size) / 2) : $height - 30;
            imagettftext($canvas, $size, 0, $x, $y, $this->color($canvas, 0, 0.0, 1.0), $font, $label);
        }

        ob_start();
        imagejpeg($canvas, null, 82);
        $contents = (string) ob_get_clean();
        imagedestroy($canvas);

        $fileName = 'fake-'.Str::uuid().'.jpg';
        $path = "fake/{$fileName}";
        Storage::disk('media')->put($path, $contents, ['visibility' => 'public']);

        $media = Media::query()->create([
            'uploaded_by' => $this->userId,
            'original_name' => "sample-{$kind}-{$number}.jpg",
            'file_name' => $fileName,
            'disk' => 'media',
            'storage_path' => $path,
            'mime_type' => 'image/jpeg',
            'file_extension' => 'jpg',
            'file_size' => strlen($contents),
            'width' => $width,
            'height' => $height,
            'alt_text' => "নমুনা ছবি {$number}",
            'caption' => 'প্রতীকী ছবি',
            'credit' => 'নমুনা আলোকচিত্রী',
            'media_type' => 'image',
            'checksum' => hash('sha256', $contents),
        ]);

        (new GenerateImageVariants((int) $media->getKey()))->handle();

        return $media->refresh();
    }

    private function fontPath(): string
    {
        foreach (self::FONTS as $font) {
            if (is_file($font)) {
                return $font;
            }
        }

        throw new LogicException('Fake image seeding requires a supported TrueType font.');
    }

    private function color(GdImage $image, int $hue, float $saturation, float $lightness): int
    {
        $channel = function (int $n) use ($hue, $saturation, $lightness): int {
            $k = fmod($n + $hue / 30, 12);
            $a = $saturation * min($lightness, 1 - $lightness);

            return max(0, min(255, (int) round(255 * ($lightness - $a * max(-1, min($k - 3, 9 - $k, 1))))));
        };

        return (int) imagecolorallocate($image, $channel(0), $channel(8), $channel(4));
    }
}
