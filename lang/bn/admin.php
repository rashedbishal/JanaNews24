<?php

return [
    'forbidden' => 'এই পৃষ্ঠা দেখতে বা কাজটি করতে আপনার অনুমতি নেই।',
    'last_super_admin_required' => 'অন্তত একজন সক্রিয় সুপার অ্যাডমিন থাকতে হবে।',
    'super_admin_permissions_not_assignable' => 'সুপার অ্যাডমিনের সব অনুমতি স্বয়ংক্রিয়; আলাদা অনুমতি দেওয়া যায় না।',
    'invalid_permission' => 'তালিকাভুক্ত অনুমতিগুলোর মধ্য থেকে নির্বাচন করুন।',
    'accounts' => [
        'created' => 'অ্যাডমিন অ্যাকাউন্ট তৈরি হয়েছে।',
        'updated' => 'অ্যাডমিন অ্যাকাউন্ট হালনাগাদ হয়েছে।',
        'activated' => 'অ্যাডমিন অ্যাকাউন্ট সক্রিয় হয়েছে।',
        'deactivated' => 'অ্যাডমিন অ্যাকাউন্ট নিষ্ক্রিয় হয়েছে।',
        'deleted' => 'অ্যাডমিন অ্যাকাউন্ট মুছে ফেলা হয়েছে।',
        'password_reset' => 'অ্যাডমিনের পাসওয়ার্ড রিসেট হয়েছে।',
    ],
    'locale' => [
        'updated' => 'ভাষার পছন্দ হালনাগাদ হয়েছে।',
    ],
    'settings' => [
        'updated' => 'সাইট সেটিংস হালনাগাদ হয়েছে।',
        'unchanged' => 'কোনো পরিবর্তন করা হয়নি।',
    ],
    'enums' => [
        'article_status' => [
            'scheduled' => 'নির্ধারিত',
            'published' => 'প্রকাশিত',
            'archived' => 'আর্কাইভ করা',
        ],
        'contributor_type' => [
            'staff_reporter' => 'স্টাফ রিপোর্টার',
            'district_correspondent' => 'জেলা প্রতিনিধি',
            'guest_writer' => 'অতিথি লেখক',
            'columnist' => 'কলাম লেখক',
            'agency' => 'সংবাদ সংস্থা',
            'photographer' => 'ফটোসাংবাদিক',
        ],
        'gallery_status' => [
            'draft' => 'খসড়া',
            'published' => 'প্রকাশিত',
            'archived' => 'আর্কাইভ করা',
        ],
        'media_type' => [
            'image' => 'ছবি',
            'video' => 'ভিডিও',
            'document' => 'নথি',
        ],
        'homepage_source_type' => [
            'manual' => 'সম্পাদকের নির্বাচন',
            'latest' => 'সর্বশেষ',
            'category' => 'বিভাগ',
        ],
        'comment_status' => [
            'pending' => 'অপেক্ষমাণ',
            'approved' => 'অনুমোদিত',
            'rejected' => 'প্রত্যাখ্যাত',
            'spam' => 'স্প্যাম',
            'hidden' => 'লুকানো',
        ],
        'ad_type' => [
            'image_banner' => 'ছবির ব্যানার',
            'html_code' => 'HTML কোড',
            'network_unit' => 'নেটওয়ার্ক ইউনিট',
            'video' => 'ভিডিও',
        ],
        'video_provider' => [
            'youtube' => 'ইউটিউব',
            'facebook' => 'ফেসবুক',
        ],
        'category_kind' => [
            'editorial' => 'সম্পাদকীয় বিভাগ',
            'system_view' => 'সিস্টেম ভিউ',
        ],
    ],
    'notifications' => [
        'common' => [
            'article' => 'একটি সংবাদ',
            'title' => 'নতুন বিজ্ঞপ্তি',
        ],
        'article_approved' => [
            'title' => 'আপনার সংবাদ অনুমোদিত হয়েছে',
            'message' => '“:article” প্রকাশের জন্য অনুমোদিত হয়েছে।',
        ],
        'article_claimed' => [
            'title' => 'আপনার সংবাদ পর্যালোচনার জন্য দাবি করা হয়েছে',
            'message' => '“:article” পর্যালোচনা শুরু হয়েছে।',
        ],
        'article_published' => [
            'title' => 'আপনার সংবাদ প্রকাশিত হয়েছে',
            'message' => '“:article” এখন প্রকাশিত।',
        ],
        'article_rejected' => [
            'title' => 'আপনার সংবাদ প্রত্যাখ্যাত হয়েছে',
            'message_with_remarks' => '“:article” — :remarks',
            'message_without_remarks' => '“:article” প্রত্যাখ্যাত হয়েছে।',
        ],
        'article_submitted' => [
            'title' => 'নতুন সংবাদ পর্যালোচনার জন্য জমা হয়েছে',
            'message' => '“:article” পর্যালোচনার অপেক্ষায় রয়েছে।',
        ],
        'comments_awaiting_moderation' => [
            'title' => 'নতুন মন্তব্য পর্যালোচনার অপেক্ষায়',
            'message' => ':countটি মন্তব্য মডারেশনের অপেক্ষায় রয়েছে।',
        ],
        'review_overdue' => [
            'title' => 'পর্যালোচনার সময়সীমা পেরিয়ে গেছে',
            'message' => '“:article” পর্যালোচনার সময়সীমা অতিক্রম করেছে।',
        ],
        'scheduled_publish_failed' => [
            'title' => 'নির্ধারিত সংবাদ প্রকাশ করা যায়নি',
            'message' => '“:article” নির্ধারিত সময়ে প্রকাশ করা যায়নি। পুনরায় চেষ্টা করুন।',
        ],
        'revision_requested' => [
            'title' => 'সংবাদে সংশোধন চাওয়া হয়েছে',
            'message_with_remarks' => '“:article” — :remarks',
            'message_without_remarks' => '“:article” সংশোধন করে আবার জমা দিন।',
        ],
    ],
];
