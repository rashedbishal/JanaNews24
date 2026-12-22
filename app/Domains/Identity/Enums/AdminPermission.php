<?php

namespace App\Domains\Identity\Enums;

enum AdminPermission: string
{
    case ArticlesView = 'articles.view';
    case ArticlesCreate = 'articles.create';
    case ArticlesEdit = 'articles.edit';
    case ArticlesArchive = 'articles.archive';
    case ArticlesCorrect = 'articles.correct';
    case ArticlesDelete = 'articles.delete';

    case CategoriesView = 'categories.view';
    case CategoriesCreate = 'categories.create';
    case CategoriesEdit = 'categories.edit';
    case CategoriesDelete = 'categories.delete';
    case CategoriesReorder = 'categories.reorder';
    case TagsView = 'tags.view';
    case TagsCreate = 'tags.create';
    case TagsEdit = 'tags.edit';
    case TagsDelete = 'tags.delete';

    case ContributorsView = 'contributors.view';
    case ContributorsCreate = 'contributors.create';
    case ContributorsEdit = 'contributors.edit';
    case ContributorsDelete = 'contributors.delete';

    case MediaView = 'media.view';
    case MediaUpload = 'media.upload';
    case MediaEdit = 'media.edit';
    case MediaDelete = 'media.delete';

    case GalleriesView = 'galleries.view';
    case GalleriesCreate = 'galleries.create';
    case GalleriesEdit = 'galleries.edit';
    case GalleriesDelete = 'galleries.delete';
    case GalleriesPublish = 'galleries.publish';
    case GalleriesArchive = 'galleries.archive';
    case GalleryItemsAdd = 'galleries.items.add';
    case GalleryItemsEdit = 'galleries.items.edit';
    case GalleryItemsRemove = 'galleries.items.remove';
    case GalleryItemsReorder = 'galleries.items.reorder';

    case VideosView = 'videos.view';
    case VideosCreate = 'videos.create';
    case VideosEdit = 'videos.edit';
    case VideosDelete = 'videos.delete';

    case HomepageView = 'homepage.view';
    case HomepageSectionsCreate = 'homepage.sections.create';
    case HomepageSectionsEdit = 'homepage.sections.edit';
    case HomepageSectionsDelete = 'homepage.sections.delete';
    case HomepageSectionsReorder = 'homepage.sections.reorder';
    case HomepageItemsAdd = 'homepage.items.add';
    case HomepageItemsEdit = 'homepage.items.edit';
    case HomepageItemsRemove = 'homepage.items.remove';
    case HomepageItemsReorder = 'homepage.items.reorder';

    case BreakingNewsView = 'breaking_news.view';
    case BreakingNewsCreate = 'breaking_news.create';
    case BreakingNewsEdit = 'breaking_news.edit';
    case BreakingNewsDelete = 'breaking_news.delete';
    case BreakingNewsReorder = 'breaking_news.reorder';

    case NoticeStripsView = 'notice_strips.view';
    case NoticeStripsCreate = 'notice_strips.create';
    case NoticeStripsEdit = 'notice_strips.edit';
    case NoticeStripsDelete = 'notice_strips.delete';
    case NoticeStripsToggle = 'notice_strips.toggle';
    case NoticeStripsReorder = 'notice_strips.reorder';

    case CommentsView = 'comments.view';
    case CommentsModerate = 'comments.moderate';

    case AdvertisingView = 'advertising.view';
    case AdvertisingCreate = 'advertising.create';
    case AdvertisingEdit = 'advertising.edit';
    case AdvertisingDelete = 'advertising.delete';

    case NewsletterView = 'newsletter.view';
    case NewsletterExport = 'newsletter.export';
    case AnalyticsView = 'analytics.view';
    case AuditLogsView = 'audit_logs.view';

    case SettingsView = 'settings.view';
    case SettingsEdit = 'settings.edit';

    public function module(): string
    {
        return match ($this) {
            self::ArticlesView,
            self::ArticlesCreate,
            self::ArticlesEdit,
            self::ArticlesArchive,
            self::ArticlesCorrect,
            self::ArticlesDelete => 'articles',

            self::CategoriesView,
            self::CategoriesCreate,
            self::CategoriesEdit,
            self::CategoriesDelete,
            self::CategoriesReorder,
            self::TagsView,
            self::TagsCreate,
            self::TagsEdit,
            self::TagsDelete => 'taxonomy',

            self::ContributorsView,
            self::ContributorsCreate,
            self::ContributorsEdit,
            self::ContributorsDelete => 'contributors',

            self::MediaView,
            self::MediaUpload,
            self::MediaEdit,
            self::MediaDelete => 'media',

            self::GalleriesView,
            self::GalleriesCreate,
            self::GalleriesEdit,
            self::GalleriesDelete,
            self::GalleriesPublish,
            self::GalleriesArchive,
            self::GalleryItemsAdd,
            self::GalleryItemsEdit,
            self::GalleryItemsRemove,
            self::GalleryItemsReorder => 'galleries',

            self::VideosView,
            self::VideosCreate,
            self::VideosEdit,
            self::VideosDelete => 'videos',

            self::HomepageView,
            self::HomepageSectionsCreate,
            self::HomepageSectionsEdit,
            self::HomepageSectionsDelete,
            self::HomepageSectionsReorder,
            self::HomepageItemsAdd,
            self::HomepageItemsEdit,
            self::HomepageItemsRemove,
            self::HomepageItemsReorder => 'homepage',

            self::BreakingNewsView,
            self::BreakingNewsCreate,
            self::BreakingNewsEdit,
            self::BreakingNewsDelete,
            self::BreakingNewsReorder => 'breaking_news',

            self::NoticeStripsView,
            self::NoticeStripsCreate,
            self::NoticeStripsEdit,
            self::NoticeStripsDelete,
            self::NoticeStripsToggle,
            self::NoticeStripsReorder => 'notice_strips',

            self::CommentsView,
            self::CommentsModerate => 'comments',

            self::AdvertisingView,
            self::AdvertisingCreate,
            self::AdvertisingEdit,
            self::AdvertisingDelete => 'advertising',

            self::NewsletterView,
            self::NewsletterExport => 'newsletter',
            self::AnalyticsView => 'analytics',
            self::AuditLogsView => 'audit_logs',

            self::SettingsView,
            self::SettingsEdit => 'settings',
        };
    }

    public function translationKey(): string
    {
        return 'permissions.'.$this->value;
    }

    public function isSensitive(): bool
    {
        return in_array($this, [
            self::ArticlesDelete,
            self::SettingsView,
            self::SettingsEdit,
        ], true);
    }

    /**
     * @return list<AdminPermission>
     */
    public function requires(): array
    {
        return match ($this) {
            self::ArticlesCreate,
            self::ArticlesEdit,
            self::ArticlesArchive,
            self::ArticlesCorrect,
            self::ArticlesDelete => [self::ArticlesView],

            self::CategoriesCreate,
            self::CategoriesEdit,
            self::CategoriesDelete,
            self::CategoriesReorder => [self::CategoriesView],
            self::TagsCreate,
            self::TagsEdit,
            self::TagsDelete => [self::TagsView],
            self::ContributorsCreate,
            self::ContributorsEdit,
            self::ContributorsDelete => [self::ContributorsView],

            self::MediaEdit,
            self::MediaDelete => [self::MediaView, self::MediaUpload],
            self::GalleriesCreate,
            self::GalleriesEdit,
            self::GalleriesDelete,
            self::GalleriesPublish,
            self::GalleriesArchive,
            self::GalleryItemsAdd,
            self::GalleryItemsEdit,
            self::GalleryItemsRemove,
            self::GalleryItemsReorder => [self::GalleriesView],
            self::VideosCreate,
            self::VideosEdit,
            self::VideosDelete => [self::VideosView],

            self::HomepageSectionsCreate,
            self::HomepageSectionsEdit,
            self::HomepageSectionsDelete,
            self::HomepageSectionsReorder,
            self::HomepageItemsAdd,
            self::HomepageItemsEdit,
            self::HomepageItemsRemove,
            self::HomepageItemsReorder => [self::HomepageView],
            self::BreakingNewsCreate,
            self::BreakingNewsEdit,
            self::BreakingNewsDelete,
            self::BreakingNewsReorder => [self::BreakingNewsView],
            self::NoticeStripsCreate,
            self::NoticeStripsEdit,
            self::NoticeStripsDelete,
            self::NoticeStripsToggle,
            self::NoticeStripsReorder => [self::NoticeStripsView],

            self::CommentsModerate => [self::CommentsView],
            self::AdvertisingCreate,
            self::AdvertisingEdit,
            self::AdvertisingDelete => [self::AdvertisingView],
            self::NewsletterExport => [self::NewsletterView],
            self::SettingsEdit => [self::SettingsView],
            default => [],
        };
    }

    /**
     * @param  list<AdminPermission|string>  $permissions
     * @return list<string>
     */
    public static function withDependencies(array $permissions): array
    {
        $pending = [];

        foreach ($permissions as $permission) {
            $enum = $permission instanceof self
                ? $permission
                : self::tryFrom((string) $permission);

            if ($enum instanceof self) {
                $pending[] = $enum;
            }
        }

        $resolved = [];

        while ($pending !== []) {
            $permission = array_pop($pending);

            if (isset($resolved[$permission->value])) {
                continue;
            }

            $resolved[$permission->value] = $permission->value;
            array_push($pending, ...$permission->requires());
        }

        $values = array_values($resolved);
        sort($values, SORT_STRING);

        return $values;
    }
}
