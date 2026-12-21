<?php

return [
    'forbidden' => 'You do not have permission to access this page or perform this action.',
    'last_super_admin_required' => 'At least one active super admin must remain.',
    'super_admin_permissions_not_assignable' => 'Permissions are implicit for super admins and cannot be assigned.',
    'invalid_permission' => 'Choose only permissions from the available catalogue.',
    'accounts' => [
        'created' => 'Admin account created.',
        'updated' => 'Admin account updated.',
        'activated' => 'Admin account activated.',
        'deactivated' => 'Admin account deactivated.',
        'deleted' => 'Admin account deleted.',
        'password_reset' => 'Admin password reset.',
    ],
    'locale' => [
        'updated' => 'Language preference updated.',
    ],
    'settings' => [
        'updated' => 'Site settings updated.',
        'unchanged' => 'No changes were made.',
    ],
    'enums' => [
        'article_status' => [
            'scheduled' => 'Scheduled',
            'published' => 'Published',
            'archived' => 'Archived',
        ],
        'contributor_type' => [
            'staff_reporter' => 'Staff reporter',
            'district_correspondent' => 'District correspondent',
            'guest_writer' => 'Guest writer',
            'columnist' => 'Columnist',
            'agency' => 'News agency',
            'photographer' => 'Photojournalist',
        ],
        'gallery_status' => [
            'draft' => 'Draft',
            'published' => 'Published',
            'archived' => 'Archived',
        ],
        'media_type' => [
            'image' => 'Image',
            'video' => 'Video',
            'document' => 'Document',
        ],
        'homepage_source_type' => [
            'manual' => 'Editor selection',
            'latest' => 'Latest',
            'category' => 'Category',
        ],
        'comment_status' => [
            'pending' => 'Pending',
            'approved' => 'Approved',
            'rejected' => 'Rejected',
            'spam' => 'Spam',
            'hidden' => 'Hidden',
        ],
        'ad_type' => [
            'image_banner' => 'Image banner',
            'html_code' => 'HTML code',
            'network_unit' => 'Network unit',
            'video' => 'Video',
        ],
        'video_provider' => [
            'youtube' => 'YouTube',
            'facebook' => 'Facebook',
        ],
        'category_kind' => [
            'editorial' => 'Editorial category',
            'system_view' => 'System view',
        ],
    ],
    'notifications' => [
        'common' => [
            'article' => 'an article',
            'title' => 'New notification',
        ],
        'article_approved' => [
            'title' => 'Your article was approved',
            'message' => '“:article” was approved for publication.',
        ],
        'article_claimed' => [
            'title' => 'Your article was claimed for review',
            'message' => 'Review has started for “:article”.',
        ],
        'article_published' => [
            'title' => 'Your article was published',
            'message' => '“:article” is now published.',
        ],
        'article_rejected' => [
            'title' => 'Your article was rejected',
            'message_with_remarks' => '“:article” — :remarks',
            'message_without_remarks' => '“:article” was rejected.',
        ],
        'article_submitted' => [
            'title' => 'A new article was submitted for review',
            'message' => '“:article” is awaiting review.',
        ],
        'comments_awaiting_moderation' => [
            'title' => 'New comments are awaiting review',
            'message' => ':count comments are awaiting moderation.',
        ],
        'review_overdue' => [
            'title' => 'The review deadline has passed',
            'message' => 'The review deadline for “:article” has passed.',
        ],
        'scheduled_publish_failed' => [
            'title' => 'Scheduled article could not be published',
            'message' => '“:article” could not be published as scheduled. Please try again.',
        ],
        'revision_requested' => [
            'title' => 'Changes were requested on an article',
            'message_with_remarks' => '“:article” — :remarks',
            'message_without_remarks' => 'Please revise and resubmit “:article”.',
        ],
    ],
];
