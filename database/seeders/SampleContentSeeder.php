<?php

namespace Database\Seeders;

use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertisement;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\StaffRole;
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
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

/**
 * A complete sample news site (500 articles with pictures, categories, tags,
 * writers, galleries, videos, comments, readers, ads, notices, analytics and
 * settings) for showing the product to its owner. It is safe on a live server:
 * no Faker, no factories, no known passwords.
 *
 *     php artisan db:seed --class=SampleContentSeeder --force
 *
 * Everything it creates is recorded, so it can be removed again with
 *
 *     php artisan sample-content:remove
 *
 * Every person, place and event is invented. While it is installed the site
 * tells search engines not to index anything (robots.txt Disallow: /); removing
 * the sample content restores the previous rules.
 */
class SampleContentSeeder extends Seeder
{
    public const MANIFEST_KEY = 'sample_content.manifest';

    public const MEDIA_DIRECTORY = 'sample';

    private const ARTICLES = 500;

    private const PHOTOS = 120;

    private const CATEGORY_ORDER = [
        'bangladesh', 'saradesh', 'politics', 'international', 'economy', 'sports', 'entertainment',
        'technology', 'education', 'health', 'lifestyle', 'opinion', 'special-report',
    ];

    private const PLACES = [
        'নদীপুর', 'শ্যামলগঞ্জ', 'কাশবনহাট', 'রূপনগর', 'মেঘনাতলা', 'সবুজবাগ', 'পলাশতলী', 'চরফুলবাড়ী',
        'বকুলহাট', 'শাপলাডাঙ্গা', 'দক্ষিণচর', 'নীলগঞ্জ', 'হাওরপাড়', 'তালতলী', 'আমতলা', 'সোনাডাঙ্গা',
        'জারুলবাড়ী', 'কদমতলী', 'পদ্মাচর', 'শালবন', 'কুয়াশাপুর', 'মধুমতীপাড়', 'ধানসিঁড়ি', 'বিলঝিল',
    ];

    private const INTERNATIONAL_PLACES = [
        'মারিনা বে', 'ভেলোরা', 'ক্রিস্টালপোর্ট', 'অ্যাম্বার সিটি', 'নর্দার্ন লেক', 'সানরাইজ প্রদেশ',
        'হোয়াইট রিভার', 'গোল্ডেন কোস্ট', 'সিলভার ভ্যালি', 'পাইনহিল', 'ব্লু হারবার', 'ম্যাপলফিল্ড',
        'ওয়েস্টল্যান্ড', 'ইস্টরিজ', 'সেন্ট্রাল ডেল্টা', 'আইভরি কোস্ট', 'কোরাল দ্বীপ', 'রেড ক্লিফ',
        'গ্রিন পার্ক', 'স্কাই হিল', 'ফক্স ক্রিক', 'লেকভিউ', 'ক্লাউড ব্লাফ', 'স্টার বে',
    ];

    /** @var array<string, list<string>> */
    private const HEADLINES = [
        'bangladesh' => [
            '%sে নতুন সেতু চালু, যাতায়াতে স্বস্তি', '%sের বাজারে বেড়েছে শীতের সবজির সরবরাহ',
            '%sে সড়ক সংস্কারের কাজ শুরু, দুর্ভোগ কমার আশা', '%sের হাসপাতালে যুক্ত হলো আধুনিক যন্ত্রপাতি',
            '%sে বিদ্যুৎ সংযোগ পেল শতাধিক পরিবার', '%sের খালে নাব্যতা ফেরাতে খনন শুরু',
            '%sে স্থানীয় উদ্যোক্তাদের মেলায় ভিড়', '%sে নতুন বাসস্ট্যান্ড উদ্বোধন, যাত্রীদের সুবিধা বাড়ল',
        ],
        'saradesh' => [
            '%sে কৃষকদের মাঝে বীজ বিতরণ', '%sের গ্রামে পৌঁছাল সুপেয় পানি', '%sে তিন দিনের কৃষি মেলা শুরু',
            '%sের হাটে নতুন সবজির আগমন, দাম নাগালে', '%sে কিশোরীদের জন্য চালু হলো স্বাস্থ্য কর্মসূচি',
            '%sের নদীভাঙন রোধে বাঁধ নির্মাণ শুরু', '%sে বৃক্ষমেলায় মানুষের উপচে পড়া ভিড়', '%sে নতুন পাঠাগারের যাত্রা',
        ],
        'politics' => [
            '%sে নাগরিক সংলাপে অংশ নিলেন বিভিন্ন মতের প্রতিনিধি', 'স্থানীয় সরকার নিয়ে %sে মতবিনিময় সভা',
            '%sে ভোটার সচেতনতা কর্মসূচি', 'নীতিনির্ধারকদের সঙ্গে %sের তরুণদের আলোচনা',
            '%sে বাজেট নিয়ে জনশুনানি অনুষ্ঠিত', '%sে সুশাসন নিয়ে গোলটেবিল বৈঠক',
            '%sের ইউনিয়ন পরিষদে উন্নয়ন পরিকল্পনা অনুমোদন', 'স্বচ্ছতা বাড়াতে %sে চালু হলো তথ্যকেন্দ্র',
        ],
        'international' => [
            'জলবায়ু সম্মেলনে নতুন তহবিল নিয়ে আলোচনা, আয়োজক শহর %s', '%sে সমুদ্রপথে পণ্য পরিবহনে নতুন চুক্তি',
            '%sে বিজ্ঞানীদের আন্তর্জাতিক সম্মেলন শুরু', '%sের বন্দরে বাণিজ্য বেড়েছে, বলছে নতুন প্রতিবেদন',
            'শীতল আবহাওয়ায় বিপর্যস্ত %sের জনজীবন', '%sে আঞ্চলিক সহযোগিতা নিয়ে শীর্ষ বৈঠক',
            '%sে নবায়নযোগ্য জ্বালানির বড় প্রকল্প উদ্বোধন', 'শিক্ষা বিনিময় কর্মসূচিতে যুক্ত হলো %s',
        ],
        'economy' => [
            '%sের ক্ষুদ্র উদ্যোক্তাদের জন্য সহজ শর্তে ঋণ', 'রপ্তানি আয়ে ইতিবাচক ধারা, শীর্ষে %sের পণ্য',
            '%sে নতুন শিল্পাঞ্চলের কাজ শুরু', 'কৃষিপণ্যের দাম স্থিতিশীল রাখতে %sে বিশেষ উদ্যোগ',
            '%sে ডিজিটাল লেনদেন বেড়েছে কয়েকগুণ', 'তাঁতপণ্যের নতুন বাজার খুলছে %sে',
            '%sের মৎস্যজীবীদের জন্য বিশেষ প্রণোদনা', 'পাইকারি বাজারে স্বস্তি, %sে কমেছে নিত্যপণ্যের দাম',
        ],
        'sports' => [
            'শেষ ওভারের রোমাঞ্চে জিতল %s একাদশ', 'জোড়া গোলে ফাইনালে %s ক্লাব', '%sে শুরু হলো আন্তঃজেলা ক্রীড়া প্রতিযোগিতা',
            '%sের কিশোরী দলের দুর্দান্ত জয়', 'জাতীয় সাঁতারে সোনা জিতলেন %sের তরুণ', '%sে উদ্বোধন হলো নতুন স্টেডিয়াম',
            'টাইব্রেকারে নাটকীয় জয় পেল %s', '%sের মাঠে বর্ষার আগে শেষ ম্যাচে দর্শকের ঢল',
        ],
        'entertainment' => [
            'মুক্তি পেল নতুন চলচ্চিত্র “নীল জোনাকি”', '%sে জমে উঠল নাট্যোৎসব', 'নতুন গানের অ্যালবাম প্রকাশ, শ্রোতাদের সাড়া',
            '%sে লোকসংগীত সন্ধ্যায় মুগ্ধ দর্শক', '%sের তরুণদের নির্মিত স্বল্পদৈর্ঘ্য চলচ্চিত্র উৎসবে প্রশংসিত',
            'বইমেলার আদলে %sে বসেছে তিন দিনের সাহিত্য আসর', '%sে চিত্রকলা প্রদর্শনী শুরু', 'শিশুদের জন্য %sে পুতুলনাচের আয়োজন',
        ],
        'technology' => [
            'বাংলা ভাষার জন্য নতুন কৃত্রিম বুদ্ধিমত্তা টুল', '%sের শিক্ষার্থীদের তৈরি অ্যাপ পেল জাতীয় স্বীকৃতি',
            '%sে চালু হলো বিনামূল্যে ওয়াইফাই এলাকা', 'কৃষকদের জন্য আবহাওয়ার পূর্বাভাস দেবে নতুন মোবাইল অ্যাপ',
            '%sে তরুণ উদ্যোক্তাদের প্রযুক্তি মেলা', 'সাইবার নিরাপত্তা নিয়ে %sে কর্মশালা',
            '%sের স্কুলে বসল স্মার্ট ক্লাসরুম', 'সৌরশক্তিচালিত চার্জিং স্টেশন চালু হলো %sে',
        ],
        'education' => [
            '%sের বিদ্যালয়ে চালু হলো ডিজিটাল পাঠাগার', 'বার্ষিক পরীক্ষার ফল প্রকাশ, উৎসবে মেতেছে %sের শিক্ষার্থীরা',
            '%sে উপবৃত্তি পেল শতাধিক শিক্ষার্থী', 'গণিত অলিম্পিয়াডে সেরা %sের কিশোর',
            '%sে নতুন কলেজ ভবনের ভিত্তিপ্রস্তর স্থাপন', 'শিক্ষকদের প্রশিক্ষণ কর্মসূচি শুরু %sে',
            '%sের মেয়েদের জন্য বিজ্ঞান মেলা', 'ঝরে পড়া রোধে %sে অভিভাবক সমাবেশ',
        ],
        'health' => [
            'শীতে শিশুদের যত্নে চিকিৎসকদের পরামর্শ', '%sে বিনামূল্যে চক্ষুসেবা ক্যাম্প', '%sের কমিউনিটি ক্লিনিকে বেড়েছে রোগীর সংখ্যা',
            'ডেঙ্গু প্রতিরোধে %sে পরিচ্ছন্নতা অভিযান', '%sে মাতৃস্বাস্থ্য সেবায় নতুন উদ্যোগ',
            'পুষ্টিকর খাবার নিয়ে %sে সচেতনতা সভা', '%sে টিকাদান কর্মসূচিতে সাড়া', 'প্রবীণদের জন্য %sে বিশেষ স্বাস্থ্য শিবির',
        ],
        'lifestyle' => [
            'ঘরেই তৈরি করুন শীতের পিঠা', 'ছুটিতে ঘুরে আসতে পারেন %s থেকে', 'ছোট বারান্দায় সবজি চাষের সহজ কৌশল',
            '%sের কারিগরদের হাতে তৈরি পোশাকের নতুন সংগ্রহ', 'সকালের হালকা ব্যায়ামে সুস্থ থাকার উপায়',
            '%sে ঐতিহ্যবাহী রান্নার প্রতিযোগিতা', 'বই পড়ার অভ্যাস গড়তে ছোটদের সঙ্গে যা করবেন', 'পুরোনো জিনিসে নতুন রূপ: %sের সৃজনশীল উদ্যোগ',
        ],
        'opinion' => [
            'নদী বাঁচলে তবেই বাঁচবে জনপদ', 'আমাদের পাঠাভ্যাস কোথায় হারাল', 'যানজট কমাতে চাই পরিকল্পিত নগর',
            '%sের উদাহরণ: স্থানীয় উদ্যোগেই সমাধান', 'তরুণদের হাতেই গড়ে উঠুক আগামীর সমাজ',
            'শিক্ষায় বিনিয়োগই সবচেয়ে নিরাপদ বিনিয়োগ', 'গ্রাম থেকে শহরে: %sের মানুষের গল্প', 'স্বাস্থ্যসেবা হোক সবার দোরগোড়ায়',
        ],
        'special-report' => [
            'বদলে যাওয়া %s: এক দশকের গল্প', 'হারিয়ে যেতে বসেছে %sের তাঁতপল্লির ঐতিহ্য', '%sের হাওরে জীবিকার লড়াই',
            'ভাঙনের মুখে %s: ঘর ছাড়ছে শতাধিক পরিবার', '%sের নারী উদ্যোক্তাদের সংগ্রাম ও সাফল্য',
            'নীরব বিপ্লব: %sে সৌরবিদ্যুতে বদলেছে জীবন', '%sের মেলা: প্রাণের উৎসব, জীবিকার বাজার', 'আলোর পথে %s: প্রথম প্রজন্মের শিক্ষার্থীরা',
        ],
    ];

    private const SENTENCES = [
        'স্থানীয় বাসিন্দারা জানান, দীর্ঘদিনের প্রত্যাশার পর এই উদ্যোগ বাস্তবায়িত হয়েছে।',
        'সংশ্লিষ্ট কর্মকর্তারা বলছেন, কাজের অগ্রগতি নিয়মিত পর্যবেক্ষণ করা হচ্ছে।',
        'এলাকার ব্যবসায়ীরা আশা করছেন, এতে অর্থনীতিতে নতুন গতি আসবে।',
        'তবে কেউ কেউ রক্ষণাবেক্ষণ নিয়ে উদ্বেগ প্রকাশ করেছেন।',
        'বিশেষজ্ঞদের মতে, পরিকল্পিত ব্যবস্থাপনা ছাড়া দীর্ঘমেয়াদে সুফল পাওয়া কঠিন।',
        'আয়োজকেরা জানিয়েছেন, আগামী মাসে কর্মসূচির পরিধি আরও বাড়ানো হবে।',
        'সকাল থেকেই সেখানে নানা বয়সী মানুষের ভিড় দেখা যায়।',
        'একজন অংশগ্রহণকারী বলেন, এমন আয়োজন আরও বেশি হওয়া দরকার।',
        'প্রাথমিক হিসাবে কয়েক হাজার পরিবার এর আওতায় আসবে।',
        'বিষয়টি নিয়ে জনমনে ইতিবাচক সাড়া পড়েছে।',
        '%sের মানুষ দীর্ঘদিন ধরে এমন একটি সুযোগের অপেক্ষায় ছিলেন।',
        'প্রশাসনের পক্ষ থেকে বলা হয়েছে, সবার সহযোগিতায় কাজটি সময়মতো শেষ হবে।',
        'স্থানীয় তরুণেরা স্বেচ্ছাসেবক হিসেবে এগিয়ে এসেছেন।',
        'কর্মসূচির প্রথম ধাপে বিশেষ গুরুত্ব পাচ্ছে নারী ও শিশুরা।',
        'আলোচনায় উঠে এসেছে স্বচ্ছতা ও জবাবদিহির বিষয়টি।',
        'বর্ষার আগেই প্রয়োজনীয় প্রস্তুতি সম্পন্ন করার তাগিদ দিয়েছেন সংশ্লিষ্টরা।',
        'অনুষ্ঠানে উপস্থিত অতিথিরা উদ্যোগটির প্রশংসা করেন।',
        'এ নিয়ে পরবর্তী সভা আগামী সপ্তাহে অনুষ্ঠিত হওয়ার কথা রয়েছে।',
        'বয়স্ক মানুষেরা বলছেন, আগে এমন সুবিধা কল্পনাও করা যেত না।',
        'শিক্ষার্থীদের অংশগ্রহণে পুরো এলাকায় উৎসবের আমেজ তৈরি হয়েছে।',
        'কর্তৃপক্ষ জানিয়েছে, খরচ কমাতে স্থানীয় উপকরণ ব্যবহার করা হচ্ছে।',
        'পরিবেশের ক্ষতি যেন না হয়, সে বিষয়ে আলাদা নজর রাখা হচ্ছে।',
        'প্রকল্পের সুফল পেতে আরও কিছুটা সময় লাগবে বলে মনে করছেন বিশেষজ্ঞেরা।',
        'সবার মতামত নিয়েই পরবর্তী সিদ্ধান্ত নেওয়া হবে বলে জানানো হয়েছে।',
        'স্থানীয় সংবাদকর্মীদের সঙ্গে আলাপে এসব তথ্য জানা গেছে।',
        'প্রতিদিন গড়ে কয়েকশ মানুষ এখান থেকে সেবা নিচ্ছেন।',
        'নিয়মিত তদারকির জন্য একটি কমিটি গঠন করা হয়েছে।',
        'এ ধরনের কর্মসূচি অন্য এলাকাতেও ছড়িয়ে দেওয়ার পরিকল্পনা আছে।',
        'তথ্যপ্রযুক্তির ব্যবহারে সেবার মান আগের চেয়ে অনেক বেড়েছে বলে জানান বাসিন্দারা।',
        'সবশেষ খবর অনুযায়ী, কাজের পরবর্তী ধাপ খুব শিগগির শুরু হবে।',
    ];

    private const COMMENTS = [
        'খুব ভালো উদ্যোগ, আশা করি সবাই উপকৃত হবেন।', 'খবরটি জানানোর জন্য ধন্যবাদ।', 'আরও বিস্তারিত তথ্য পেলে ভালো হতো।',
        'আমাদের এলাকাতেও এমন কিছু দরকার।', 'কাজটা যেন সময়মতো শেষ হয়, সেটাই চাই।', 'ছবিগুলো দারুণ এসেছে।',
        'এমন ইতিবাচক খবর আরও চাই।', 'বিষয়টি নিয়ে আরও আলোচনা হওয়া দরকার।', 'স্থানীয় মানুষের মতামতও নেওয়া উচিত।',
        'প্রতিবেদনটি তথ্যবহুল ও সুন্দরভাবে লেখা।',
    ];

    private const TAGS = [
        ['নদী', 'river'], ['কৃষি', 'agriculture'], ['শীত', 'winter'], ['উন্নয়ন', 'development'], ['শিক্ষার্থী', 'students'],
        ['পরিবেশ', 'environment'], ['উৎসব', 'festival'], ['যোগাযোগ', 'transport'], ['স্বাস্থ্যসেবা', 'healthcare'],
        ['বাজার', 'market'], ['প্রযুক্তি', 'tech'], ['নারী', 'women'], ['তরুণ', 'youth'], ['সংস্কৃতি', 'culture'],
        ['বন্যা', 'flood'], ['বিদ্যুৎ', 'electricity'], ['ক্রীড়া', 'games'], ['সাহিত্য', 'literature'],
        ['উদ্যোক্তা', 'entrepreneurs'], ['জলবায়ু', 'climate'], ['গ্রামীণ জীবন', 'village-life'], ['শহর', 'city-life'],
        ['স্থানীয় সরকার', 'local-government'], ['প্রতিবেদন', 'reports'],
    ];

    private const PEOPLE = [
        ['অর্ণব হালদার', 'staff_reporter', 'নিজস্ব প্রতিবেদক', 'arnab-halder'],
        ['মৃত্তিকা সেন', 'staff_reporter', 'জ্যেষ্ঠ প্রতিবেদক', 'mrittika-sen'],
        ['তানভীর রূপক', 'district_correspondent', 'জেলা প্রতিনিধি', 'tanvir-rupak'],
        ['নওশীন বকুল', 'district_correspondent', 'জেলা প্রতিনিধি', 'nawsheen-bakul'],
        ['ড. সাগর মল্লিক', 'columnist', 'কলাম লেখক', 'sagar-mallik'],
        ['ইরা চৌধুরী', 'guest_writer', 'অতিথি লেখক', 'ira-chowdhury'],
        ['রাতুল আকাশ', 'photographer', 'আলোকচিত্রী', 'ratul-akash'],
        ['শিউলি আহমেদ', 'staff_reporter', 'ক্রীড়া প্রতিবেদক', 'shiuli-ahmed'],
        ['কাজল দাশ', 'columnist', 'কলাম লেখক', 'kajol-dash'],
        ['ফারহান রহমান', 'district_correspondent', 'জেলা প্রতিনিধি', 'farhan-rahman'],
        ['মেঘলা ইসলাম', 'guest_writer', 'অতিথি লেখক', 'meghla-islam'],
        ['নমুনা সংবাদ সংস্থা', 'agency', 'সংবাদ সংস্থা', 'sample-news-agency'],
    ];

    private const READERS = ['রিমি', 'সাদিক', 'তৃষা', 'ফাহিম', 'মিতু', 'অয়ন', 'নুসরাত', 'রাফি', 'সুমি', 'জিসান', 'লিনা', 'আদনান'];

    private const GALLERY_TITLES = [
        ['নদীপাড়ের জীবন', 'river-side-life'], ['শীতের সকাল', 'winter-morning'], ['গ্রামীণ মেলার রং', 'village-fair-colours'],
        ['শহরের রাত', 'city-at-night'], ['হাওরের বর্ষা', 'monsoon-in-the-haor'], ['ধানক্ষেতের সোনালি দিন', 'golden-days-of-harvest'],
        ['বাজারের সকাল', 'morning-at-the-market'], ['খেলার মাঠ', 'the-playground'],
    ];

    /**
     * @var array<string, list<int>>
     */
    private array $created = [];

    /**
     * @var array<string, string|null>
     */
    private array $settingsBefore = [];

    private int $imageCounter = 0;

    private int $userId = 0;

    public function run(): void
    {
        $this->userId = $this->guardAgainstUnsafeRun();
        $this->created = [];
        $this->settingsBefore = [];
        $this->imageCounter = 0;
        mt_srand(2412);

        try {
            DB::transaction(function (): void {
                $photos = [];
                for ($i = 0; $i < self::PHOTOS; $i++) {
                    $photos[] = $this->image(['scene', 'city', 'field', 'water'][$i % 4], 1600, 900);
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
                $this->saveManifest();
            });
        } catch (Throwable $exception) {
            // The pictures live outside the database transaction.
            Storage::disk('media')->deleteDirectory(self::MEDIA_DIRECTORY);

            throw $exception;
        }

        Artisan::call('cache:clear');

        $this->say(sprintf(
            'Sample content installed: %d articles, %d pictures. Remove it later with: php artisan sample-content:remove',
            count($this->created['articles'] ?? []),
            count($this->created['media'] ?? []),
        ));
    }

    private function guardAgainstUnsafeRun(): int
    {
        $userId = User::query()
            ->where('role', StaffRole::SuperAdmin->value)
            ->where('is_active', true)
            ->value('id');

        if ($userId === null) {
            throw new RuntimeException('Create the super admin first: php artisan admin:bootstrap-super-admin');
        }

        if (DB::table('site_settings')->where('setting_key', self::MANIFEST_KEY)->exists()) {
            throw new RuntimeException('Sample content is already installed. Remove it first: php artisan sample-content:remove');
        }

        foreach (self::CATEGORY_ORDER as $slug) {
            if (! Category::query()->where('slug', $slug)->exists()) {
                throw new RuntimeException('The standard categories are missing. Run CategorySeeder, HomepageSectionSeeder and SiteSettingSeeder first.');
            }
        }

        if (Article::withTrashed()->exists() && ! config('jananews.allow_sample_content_with_articles')) {
            throw new RuntimeException('This site already has articles, so sample content was not added. Sample news is meant for an empty site.');
        }

        return (int) $userId;
    }

    /**
     * @param  list<Media>  $photos
     * @return array<string, array{id: int, ids: list<int>}>
     */
    private function categories(array $photos): array
    {
        $children = [
            'bangladesh' => [['রাজধানী', 'dhaka-city'], ['অপরাধ ও আইন', 'crime-and-law']],
            'sports' => [['ক্রিকেট', 'cricket'], ['ফুটবল', 'football']],
            'technology' => [['গ্যাজেট', 'gadgets']],
        ];
        $result = [];

        foreach (self::CATEGORY_ORDER as $index => $slug) {
            $category = Category::query()->where('slug', $slug)->firstOrFail();

            if ($category->image_media_id === null) {
                $category->forceFill(['image_media_id' => $photos[$index]->getKey()])->save();
                $this->track('category_images', (int) $category->getKey());
            }

            $ids = [(int) $category->getKey()];

            foreach ($children[$slug] ?? [] as $order => [$name, $childSlug]) {
                $child = Category::query()->where('slug', $childSlug)->first();

                if ($child === null) {
                    $child = Category::query()->create([
                        'slug' => $childSlug,
                        'parent_id' => $category->getKey(),
                        'name' => $name,
                        'kind' => 'editorial',
                        'show_in_menu' => true,
                        'display_order' => $order + 1,
                        'is_active' => true,
                    ]);
                    $this->track('categories', (int) $child->getKey());
                }

                $ids[] = (int) $child->getKey();
            }

            $result[$slug] = ['id' => (int) $category->getKey(), 'ids' => $ids];
        }

        return $result;
    }

    /** @return list<Contributor> */
    private function contributors(): array
    {
        $contributors = [];

        foreach (self::PEOPLE as $index => [$name, $type, $designation, $slug]) {
            $contributor = Contributor::query()->create([
                'name' => $name,
                'name_en' => 'Sample Contributor '.($index + 1),
                'slug' => $slug,
                'designation' => $designation,
                'bio' => $this->paragraph(3),
                'profile_media_id' => $this->image('portrait', 800, 800)->getKey(),
                'contributor_type' => $type,
                'is_active' => true,
            ]);
            $this->track('contributors', (int) $contributor->getKey());
            $contributors[] = $contributor;
        }

        return $contributors;
    }

    /** @return list<int> */
    private function tags(): array
    {
        $ids = [];

        foreach (self::TAGS as [$name, $slug]) {
            $tag = Tag::query()->firstOrCreate(['slug' => $slug], ['name' => $name]);

            if ($tag->wasRecentlyCreated) {
                $this->track('tags', (int) $tag->getKey());
            }

            $ids[] = (int) $tag->getKey();
        }

        return $ids;
    }

    /** @return list<ExternalVideo> */
    private function videos(): array
    {
        // Openly licensed Blender Foundation films, so the embeds really play.
        $films = [
            'aqz-KE-bpKQ' => 'Big Buck Bunny',
            'eRsGyueVLvQ' => 'Sintel',
            'R6MlUcmOul8' => 'Tears of Steel',
            'TLkA0RELQ1g' => 'Elephants Dream',
            'Z4C82eyhwgU' => 'Caminandes 2',
        ];
        $videos = [];

        foreach ($films as $id => $title) {
            $video = ExternalVideo::query()->firstOrCreate(
                ['provider' => 'youtube', 'provider_video_id' => $id],
                [
                    'original_url' => "https://www.youtube.com/watch?v={$id}",
                    'embed_url' => "https://www.youtube-nocookie.com/embed/{$id}",
                    'title' => "ভিডিও: {$title}",
                    'description' => $this->paragraph(2),
                    'thumbnail_media_id' => $this->image('scene', 1280, 720)->getKey(),
                    'duration_seconds' => mt_rand(60, 700),
                    'caption' => 'ছোট চলচ্চিত্র',
                    'credit' => 'Blender Foundation (CC BY)',
                    'created_by' => $this->userId,
                ],
            );

            if ($video->wasRecentlyCreated) {
                $this->track('external_videos', (int) $video->getKey());
            }

            $videos[] = $video;
        }

        return $videos;
    }

    /** @return list<Reader> */
    private function readers(): array
    {
        $readers = [];

        foreach (self::READERS as $index => $name) {
            $reader = Reader::query()->firstOrCreate(
                ['email' => 'reader'.($index + 1).'@example.com'],
                [
                    'name' => "পাঠক {$name}",
                    // Nobody knows this password, so the sample readers cannot be signed in to.
                    'password_hash' => Hash::make(Str::random(40)),
                    'is_active' => true,
                    'email_verified_at' => now(),
                ],
            );

            if ($reader->wasRecentlyCreated) {
                $this->track('readers', (int) $reader->getKey());
            }

            $readers[] = $reader;
        }

        return $readers;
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
        $divisions = DB::table('divisions')->pluck('id')->all();
        $districts = DB::table('districts')->get(['id', 'division_id'])->all();
        $published = [];
        $publishedAt = now()->subMinutes(5);
        $categoryCount = count(self::CATEGORY_ORDER);

        for ($n = 0; $n < self::ARTICLES; $n++) {
            $number = $n + 1;
            $slug = self::CATEGORY_ORDER[$n % $categoryCount];
            $category = $categories[$slug];
            $i = intdiv($n, $categoryCount);
            $templates = self::HEADLINES[$slug];
            $places = $slug === 'international' ? self::INTERNATIONAL_PLACES : self::PLACES;
            $place = $places[($i + intdiv($i, 8) * 3 + ($n % $categoryCount) * 5) % count($places)];
            $title = (string) preg_replace('/[\s,:—]+$/u', '', mb_substr(sprintf($templates[$i % count($templates)], $place), 0, 120));

            $status = match (true) {
                $number % 29 === 0 => 'scheduled',
                $number % 31 === 0 => 'archived',
                default => 'published',
            };
            $photo = $number % 25 === 0 ? null : $photos[$n % count($photos)];
            $video = $number % 9 === 0 ? $videos[intdiv($number, 9) % count($videos)] : null;
            $body = $this->body($photos[($n + 7) % count($photos)], $video, $published[0] ?? null, $place);
            $date = $status === 'scheduled' ? null : $publishedAt;
            // Dates are immutable, so the stepped-back time must be assigned.
            $publishedAt = $publishedAt->subMinutes(mt_rand(12, 200));
            $categoryId = $category['ids'][$i % count($category['ids'])];

            $article = Article::query()->create([
                'author_id' => $this->userId,
                'category_id' => $categoryId,
                'title' => $title,
                'slug' => "{$slug}-news-{$number}",
                'subtitle' => $number % 4 === 0 ? $this->paragraph(1, $place, 150) : null,
                'summary' => $number % 13 === 0 ? null : $this->paragraph(2, $place, 290),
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
                'go_live_at' => $status === 'scheduled' ? now()->addDays(mt_rand(2, 30)) : null,
            ]);
            $id = (int) $article->getKey();
            $this->track('articles', $id);

            if ($date !== null) {
                $article->timestamps = false;
                $article->forceFill(['created_at' => $date, 'updated_at' => $date])->save();
            }

            $rows = [['article_id' => $id, 'category_id' => $categoryId, 'is_primary' => true]];
            if ($categoryId !== $category['id']) {
                $rows[] = ['article_id' => $id, 'category_id' => $category['id'], 'is_primary' => false];
            }
            DB::table('article_categories')->insert($rows);

            $article->tags()->attach([$tags[$n % count($tags)], $tags[($n + 5) % count($tags)], $tags[($n + 11) % count($tags)]]);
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
    private function body(Media $photo, ?ExternalVideo $video, ?Article $related, string $place): array
    {
        $text = fn (string $value, array $marks = []): array => array_filter(['type' => 'text', 'text' => $value, 'marks' => $marks]);
        $paragraph = fn (int $count): array => ['type' => 'paragraph', 'content' => [$text($this->paragraph($count, $place))]];
        $item = fn (): array => ['type' => 'listItem', 'content' => [$paragraph(1)]];

        $content = [
            $paragraph(3),
            ['type' => 'paragraph', 'content' => [
                $text('গুরুত্বপূর্ণ তথ্য: ', [['type' => 'bold']]),
                $text($this->paragraph(2, $place).' '),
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
                $text('“'.$this->paragraph(1, $place).'”', [['type' => 'italic']]),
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
        $withImages = array_values(array_filter($articles, fn (Article $article): bool => $article->featured_media_id !== null));

        foreach (['lead-news' => array_slice($withImages, 0, 1), 'important-today' => array_slice($withImages, 1, 8)] as $slug => $picks) {
            $sectionId = DB::table('homepage_sections')->where('slug', $slug)->value('id');

            if ($sectionId === null || DB::table('homepage_items')->where('section_id', $sectionId)->exists()) {
                continue;
            }

            foreach ($picks as $order => $article) {
                $this->track('homepage_items', DB::table('homepage_items')->insertGetId([
                    'section_id' => $sectionId,
                    'article_id' => $article->getKey(),
                    'display_order' => $order + 1,
                    'is_featured' => $order === 0,
                    'added_by' => $this->userId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]));
            }
        }
    }

    /** @param list<Article> $articles */
    private function breakingAndNotices(array $articles): void
    {
        foreach (array_slice($articles, 0, 6) as $order => $article) {
            $this->track('breaking_news', DB::table('breaking_news')->insertGetId([
                'article_id' => $article->getKey(),
                'display_order' => $order + 1,
                'is_active' => true,
                'created_by' => $this->userId,
                'created_at' => now(),
                'updated_at' => now(),
            ]));
        }

        $notices = [
            'নমুনা নোটিশ: শুক্রবার রাত ১২টা থেকে ২টা পর্যন্ত সার্ভার রক্ষণাবেক্ষণ চলবে।',
            'নমুনা নোটিশ: আমাদের নিউজলেটারে সাবস্ক্রাইব করুন, প্রতিদিন সকালে পান বাছাই করা খবর।',
            'নমুনা নোটিশ: পাঠকদের মতামত জানাতে নিচে মন্তব্য করার সুযোগ রয়েছে।',
        ];

        foreach ($notices as $order => $message) {
            $this->track('notice_strips', DB::table('notice_strips')->insertGetId([
                'message_json' => json_encode(['type' => 'doc', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => $message]]]]], JSON_UNESCAPED_UNICODE),
                'plain_text' => $message,
                'speed' => 'normal',
                'is_active' => true,
                'display_order' => $order + 10,
                'created_by' => $this->userId,
                'created_at' => now(),
                'updated_at' => now(),
            ]));
        }
    }

    /** @param  list<Media>  $photos */
    private function galleries(array $photos): void
    {
        foreach (self::GALLERY_TITLES as $index => [$title, $slug]) {
            $items = array_slice($photos, ($index * 9) % count($photos), 7 + ($index % 3));
            $galleryId = DB::table('galleries')->insertGetId([
                'title' => $title,
                'slug' => $slug,
                'description' => $this->paragraph(2),
                'cover_media_id' => $items[0]->getKey(),
                'created_by' => $this->userId,
                'status' => 'published',
                'published_at' => now()->subDays($index),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $this->track('galleries', $galleryId);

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

        foreach (array_slice($articles, 0, 150) as $n => $article) {
            $count = $n < 10 ? 6 : $n % 4;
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
                    'body' => self::COMMENTS[($n * 3 + $i) % count(self::COMMENTS)],
                    'status' => $status,
                    'created_at' => $date,
                    'updated_at' => $date,
                ]);
                $parentId = $i === 0 && $status === 'approved' ? $id : $parentId;
            }
        }

        foreach ($readers as $n => $reader) {
            foreach (array_slice($articles, $n * 3, 9) as $article) {
                DB::table('bookmarks')->insert(['reader_id' => $reader->getKey(), 'article_id' => $article->getKey()]);
            }
        }

        for ($i = 1; $i <= 60; $i++) {
            $this->track('newsletter_subscribers', DB::table('newsletter_subscribers')->insertGetId([
                'email' => "subscriber{$i}@example.com",
                'name' => "নমুনা গ্রাহক {$i}",
                'is_active' => $i % 5 !== 0,
                'unsubscribe_token' => Str::random(64),
                'consented_at' => now()->subDays($i),
                'confirmed_at' => $i % 5 === 0 ? null : now()->subDays($i),
                'created_at' => now()->subDays($i),
                'updated_at' => now()->subDays($i),
            ]));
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

                $count = mt_rand(5, 400) + ($n < 12 ? 800 : 0);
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
                    'visitor_hash' => hash('sha256', "sample-{$n}-{$i}"),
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
        $this->track('ad_campaigns', $campaignId);

        /** @var array<string, array{label: string, width: int, height: int}> $placements */
        $placements = config('ads.placements');

        foreach ($placements as $key => $placement) {
            $media = $this->image('ad', $placement['width'], $placement['height']);
            $ad = Advertisement::query()->create([
                'campaign_id' => $campaignId,
                'title' => "নমুনা বিজ্ঞাপন: {$placement['label']}",
                'ad_type' => 'image_banner',
                'media_id' => $media->getKey(),
                'target_url' => 'https://example.com/ad',
                'status' => 'active',
            ]);
            $this->track('advertisements', (int) $ad->getKey());

            $adPlacement = AdPlacement::query()->create([
                'advertisement_id' => $ad->getKey(),
                'placement_key' => $key,
                'page_type' => 'all',
                'is_active' => true,
            ]);
            $this->track('ad_placements', (int) $adPlacement->getKey());
        }
    }

    /** Fills settings that are still empty, and switches on the display options. */
    private function siteSettings(): void
    {
        $fill = [
            'site.tagline' => 'জনগণের খবর, সবার আগে',
            'contact' => ['address' => '১২৩ নমুনা সড়ক, ঢাকা ১০০০', 'phone' => '+880 1000-000000', 'email' => 'news@example.com'],
            'social' => ['facebook' => 'https://facebook.com/example', 'youtube' => 'https://youtube.com/@example', 'x' => 'https://x.com/example'],
            'seo.default_meta_description' => 'JanaNews24 — একটি নমুনা সংবাদ পোর্টাল।',
        ];

        foreach (['about' => 'আমাদের সম্পর্কে', 'privacy_policy' => 'গোপনীয়তা নীতি', 'editorial_policy' => 'সম্পাদকীয় নীতি', 'contact' => 'যোগাযোগ'] as $page => $title) {
            $fill["pages.{$page}"] = ['title' => $title, 'body' => implode("\n\n", [$this->paragraph(4), $this->paragraph(4), $this->paragraph(3)])];
        }

        foreach ($fill as $key => $value) {
            $current = json_decode((string) DB::table('site_settings')->where('setting_key', $key)->value('setting_value'), true);
            $isEmpty = is_array($current) ? implode('', $current) === '' : ($current === null || $current === '');

            if ($isEmpty) {
                $this->setting($key, $value);
            }
        }

        $this->setting('comments.enabled', true);
        $this->setting('display.secondary_calendar', true);
        // The articles are invented, so search engines are asked to stay away until they are removed.
        $this->setting('robots.rules', ['User-agent: *', 'Disallow: /']);
    }

    private function setting(string $key, mixed $value): void
    {
        $this->settingsBefore[$key] ??= DB::table('site_settings')->where('setting_key', $key)->value('setting_value');

        DB::table('site_settings')->updateOrInsert(
            ['setting_key' => $key],
            ['setting_value' => json_encode($value, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), 'updated_at' => now()],
        );
    }

    /** Records what was created, so that sample-content:remove can take it away again. */
    private function saveManifest(): void
    {
        DB::table('site_settings')->updateOrInsert(
            ['setting_key' => self::MANIFEST_KEY],
            [
                'setting_value' => json_encode([
                    'installed_at' => now()->toIso8601String(),
                    'created' => $this->created,
                    'settings_before' => $this->settingsBefore,
                ], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                'description' => 'Rows created by SampleContentSeeder',
                'updated_at' => now(),
            ],
        );
    }

    private function track(string $table, int $id): void
    {
        $this->created[$table][] = $id;
    }

    private function say(string $message): void
    {
        if (isset($this->command)) {
            $this->command->info($message);
        }
    }

    private function paragraph(int $sentences, ?string $place = null, ?int $maxLength = null): string
    {
        $place ??= self::PLACES[mt_rand(0, count(self::PLACES) - 1)];
        $start = mt_rand(0, count(self::SENTENCES) - 1);

        do {
            $picked = [];

            for ($i = 0; $i < $sentences; $i++) {
                $picked[] = str_replace('%s', $place, self::SENTENCES[($start + $i) % count(self::SENTENCES)]);
            }

            $text = implode(' ', $picked);
            $sentences--;
        } while ($maxLength !== null && mb_strlen($text) > $maxLength && $sentences > 0);

        return $text;
    }

    /** Draws a placeholder picture, stores it on the media disk and creates its variants. */
    private function image(string $kind, int $width, int $height): Media
    {
        $number = ++$this->imageCounter;

        if ($width < 1 || $height < 1) {
            throw new RuntimeException('Picture sizes must be positive.');
        }

        $canvas = imagecreatetruecolor($width, $height);

        if ($canvas === false) {
            throw new RuntimeException('Could not create a picture canvas.');
        }

        $hue = ($number * 47) % 360;

        match ($kind) {
            'portrait' => $this->drawPortrait($canvas, $width, $height, $hue),
            'ad' => $this->drawAd($canvas, $width, $height, $hue),
            'city' => $this->drawCity($canvas, $width, $height, $hue),
            'field' => $this->drawField($canvas, $width, $height, $hue),
            'water' => $this->drawWater($canvas, $width, $height, $hue),
            default => $this->drawScene($canvas, $width, $height, $hue),
        };

        ob_start();
        imagejpeg($canvas, null, 82);
        $contents = (string) ob_get_clean();
        imagedestroy($canvas);

        $fileName = Str::uuid().'.jpg';
        $path = self::MEDIA_DIRECTORY."/{$fileName}";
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
        $this->track('media', (int) $media->getKey());

        (new GenerateImageVariants((int) $media->getKey()))->handle();

        return $media->refresh();
    }

    private function gradient(GdImage $canvas, int $width, int $height, int $hue, float $saturation, float $topLightness, float $bottomLightness): void
    {
        for ($y = 0; $y < $height; $y++) {
            $lightness = $topLightness + ($bottomLightness - $topLightness) * $y / $height;
            imageline($canvas, 0, $y, $width, $y, $this->color($canvas, $hue, $saturation, $lightness));
        }
    }

    private function drawScene(GdImage $canvas, int $width, int $height, int $hue): void
    {
        $this->gradient($canvas, $width, $height, $hue, 0.55, 0.78, 0.5);
        $sunSize = (int) ($height * 0.22);
        imagefilledellipse($canvas, mt_rand(150, $width - 150), (int) ($height * 0.28), $sunSize, $sunSize, $this->color($canvas, 48, 0.9, 0.7));

        for ($layer = 0; $layer < 3; $layer++) {
            $points = [0, $height];
            for ($x = 0; $x <= $width; $x += (int) ($width / 8)) {
                array_push($points, $x, (int) ($height * (0.5 + 0.15 * $layer)) + mt_rand(-80, 60));
            }
            array_push($points, $width, $height);
            imagefilledpolygon($canvas, $points, $this->color($canvas, ($hue + 110) % 360, 0.45, 0.42 - 0.11 * $layer));
        }
    }

    private function drawCity(GdImage $canvas, int $width, int $height, int $hue): void
    {
        $this->gradient($canvas, $width, $height, $hue, 0.5, 0.62, 0.82);
        $ground = (int) ($height * 0.84);
        $lit = $this->color($canvas, 48, 0.95, 0.72);

        for ($x = 0; $x < $width; $x += $buildingWidth) {
            $buildingWidth = mt_rand(70, 150);
            $top = $ground - mt_rand((int) ($height * 0.18), (int) ($height * 0.58));
            imagefilledrectangle($canvas, $x, $top, $x + $buildingWidth - 4, $ground, $this->color($canvas, ($hue + 200) % 360, 0.25, 0.14 + 0.14 * mt_rand(0, 100) / 100));

            for ($windowY = $top + 14; $windowY < $ground - 18; $windowY += 26) {
                for ($windowX = $x + 10; $windowX < $x + $buildingWidth - 20; $windowX += 22) {
                    if (mt_rand(0, 100) < 45) {
                        imagefilledrectangle($canvas, $windowX, $windowY, $windowX + 9, $windowY + 12, $lit);
                    }
                }
            }
        }

        imagefilledrectangle($canvas, 0, $ground, $width, $height, $this->color($canvas, ($hue + 200) % 360, 0.2, 0.1));
    }

    private function drawField(GdImage $canvas, int $width, int $height, int $hue): void
    {
        $this->gradient($canvas, $width, $height, $hue, 0.5, 0.8, 0.6);
        $horizon = (int) ($height * 0.5);

        for ($y = $horizon, $band = 0; $y < $height; $y += 18 + $band * 3, $band++) {
            imagefilledrectangle($canvas, 0, $y, $width, $y + 18 + $band * 3, $this->color($canvas, 95 + ($hue % 30), 0.5, 0.3 + 0.05 * ($band % 4)));
        }

        for ($tree = 0; $tree < 6; $tree++) {
            $x = mt_rand(60, $width - 60);
            $base = $horizon + mt_rand(0, 40);
            imagefilledrectangle($canvas, $x - 5, $base - 60, $x + 5, $base, $this->color($canvas, 28, 0.4, 0.22));
            imagefilledellipse($canvas, $x, $base - 85, 90, 80, $this->color($canvas, 110, 0.5, 0.26));
        }
    }

    private function drawWater(GdImage $canvas, int $width, int $height, int $hue): void
    {
        $this->gradient($canvas, $width, $height, $hue, 0.55, 0.82, 0.62);
        $horizon = (int) ($height * 0.58);
        $sunSize = (int) ($height * 0.2);
        imagefilledellipse($canvas, mt_rand(200, $width - 200), $horizon - 60, $sunSize, $sunSize, $this->color($canvas, 40, 0.9, 0.72));

        for ($y = $horizon; $y < $height; $y++) {
            imageline($canvas, 0, $y, $width, $y, $this->color($canvas, 200 + ($hue % 20), 0.55, 0.58 - 0.3 * ($y - $horizon) / ($height - $horizon)));
        }

        for ($wave = 0; $wave < 40; $wave++) {
            $x = mt_rand(0, $width);
            $y = mt_rand($horizon + 10, $height - 10);
            imageline($canvas, $x, $y, $x + mt_rand(40, 140), $y, $this->color($canvas, 200, 0.4, 0.78));
        }

        $boatX = mt_rand(250, $width - 350);
        $boatY = $horizon + (int) (($height - $horizon) * 0.35);
        imagefilledpolygon($canvas, [$boatX, $boatY, $boatX + 220, $boatY, $boatX + 180, $boatY + 40, $boatX + 40, $boatY + 40], $this->color($canvas, 20, 0.45, 0.28));
        imagefilledpolygon($canvas, [$boatX + 110, $boatY - 150, $boatX + 110, $boatY - 8, $boatX + 190, $boatY - 8], $this->color($canvas, 0, 0, 0.95));
    }

    private function drawPortrait(GdImage $canvas, int $width, int $height, int $hue): void
    {
        $this->gradient($canvas, $width, $height, $hue, 0.55, 0.75, 0.4);
        $light = $this->color($canvas, ($hue + 180) % 360, 0.35, 0.85);
        imagefilledellipse($canvas, intdiv($width, 2), (int) ($height * 0.38), (int) ($width * 0.38), (int) ($height * 0.42), $light);
        imagefilledellipse($canvas, intdiv($width, 2), $height, (int) ($width * 0.8), (int) ($height * 0.75), $light);
    }

    private function drawAd(GdImage $canvas, int $width, int $height, int $hue): void
    {
        $this->gradient($canvas, $width, $height, $hue, 0.65, 0.55, 0.38);

        for ($circle = 0; $circle < 4; $circle++) {
            $size = mt_rand((int) ($height * 0.6), (int) ($height * 1.4));
            imagefilledellipse($canvas, mt_rand(0, $width), mt_rand(0, $height), $size, $size, $this->color($canvas, ($hue + 40 * $circle) % 360, 0.6, 0.62));
        }

        // GD's built-in font is small, so the label is drawn tiny and then enlarged.
        $label = "SAMPLE AD {$width}x{$height}";
        $textWidth = max(1, imagefontwidth(5) * strlen($label));
        $textHeight = max(1, imagefontheight(5));
        $small = imagecreatetruecolor($textWidth, $textHeight);

        if ($small === false) {
            return;
        }

        imagealphablending($small, false);
        imagefill($small, 0, 0, (int) imagecolorallocatealpha($small, 0, 0, 0, 127));
        imagesavealpha($small, true);
        imagestring($small, 5, 0, 0, $label, (int) imagecolorallocate($small, 255, 255, 255));

        $scale = max(1, (int) floor(min($width * 0.8 / $textWidth, $height * 0.5 / $textHeight)));
        imagecopyresized(
            $canvas,
            $small,
            (int) (($width - $textWidth * $scale) / 2),
            (int) (($height - $textHeight * $scale) / 2),
            0,
            0,
            $textWidth * $scale,
            $textHeight * $scale,
            $textWidth,
            $textHeight,
        );
        imagedestroy($small);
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
