<?php

use App\Domains\Advertising\Http\Controllers\Admin\AdvertisingController;
use App\Domains\Analytics\Http\Controllers\Admin\AnalyticsController;
use App\Domains\Audit\Http\Controllers\Admin\AuditLogController;
use App\Domains\BreakingNews\Http\Controllers\Admin\BreakingNewsController as AdminBreakingNewsController;
use App\Domains\Contributors\Http\Controllers\Admin\ContributorController;
use App\Domains\Contributors\Http\Controllers\Admin\ContributorSearchController;
use App\Domains\Editorial\Http\Controllers\Admin\ArticleController;
use App\Domains\Editorial\Http\Controllers\Admin\ArticlePublishController;
use App\Domains\Editorial\Http\Controllers\Admin\CorrectionController;
use App\Domains\Editorial\Http\Controllers\Admin\DashboardController;
use App\Domains\Editorial\Http\Controllers\Admin\DeletedArticleController;
use App\Domains\Editorial\Http\Controllers\Admin\DirectArticleController;
use App\Domains\Editorial\Http\Controllers\Admin\SlugController;
use App\Domains\Engagement\Http\Controllers\Admin\CommentModerationController;
use App\Domains\Engagement\Http\Controllers\Admin\NewsletterSubscriberController;
use App\Domains\Homepage\Http\Controllers\Admin\HomepageController;
use App\Domains\Homepage\Http\Controllers\Admin\HomepageItemController;
use App\Domains\Homepage\Http\Controllers\Admin\HomepageSectionController;
use App\Domains\Homepage\Http\Controllers\Admin\PublishedArticleSearchController;
use App\Domains\Identity\Http\Controllers\Admin\AdminAccountController;
use App\Domains\Identity\Http\Controllers\Admin\LocaleController;
use App\Domains\Media\Http\Controllers\Admin\ExternalVideoController;
use App\Domains\Media\Http\Controllers\Admin\ExternalVideoResolveController;
use App\Domains\Media\Http\Controllers\Admin\GalleryController;
use App\Domains\Media\Http\Controllers\Admin\GalleryItemsController;
use App\Domains\Media\Http\Controllers\Admin\GalleryStatusController;
use App\Domains\Media\Http\Controllers\Admin\MediaController;
use App\Domains\Media\Http\Controllers\Admin\MediaPickerController;
use App\Domains\Media\Http\Controllers\Admin\MediaUploadController;
use App\Domains\NoticeStrip\Http\Controllers\Admin\NoticeStripController;
use App\Domains\Notifications\Http\Controllers\Admin\NotificationController;
use App\Domains\Settings\Http\Controllers\Admin\BackupController;
use App\Domains\Settings\Http\Controllers\Admin\SiteSettingController;
use App\Domains\Taxonomy\Http\Controllers\Admin\CategoryController;
use App\Domains\Taxonomy\Http\Controllers\Admin\CategoryOrderController;
use App\Domains\Taxonomy\Http\Controllers\Admin\CategoryTreeController;
use App\Domains\Taxonomy\Http\Controllers\Admin\TagController;
use App\Domains\Taxonomy\Http\Controllers\Admin\TagSearchController;
use App\Http\Controllers\Settings\PasswordController;
use App\Http\Controllers\Settings\ProfileController;
use App\Http\Middleware\EnsureStaffEmailIsVerified;
use App\Http\Middleware\EnsureStaffIsActive;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::middleware([
    EnsureStaffIsActive::class,
    'auth',
    EnsureStaffEmailIsVerified::class,
])->group(function (): void {
    Route::get('/', DashboardController::class)->name('dashboard');

    Route::prefix('admin-users')
        ->name('admin-users.')
        ->middleware('can:manage-admin-accounts')
        ->controller(AdminAccountController::class)
        ->group(function (): void {
            Route::get('/', 'index')->name('index');
            Route::get('/create', 'create')->name('create');
            Route::post('/', 'store')->name('store');
            Route::get('/{user}/edit', 'edit')->name('edit');
            Route::put('/{user}', 'update')->name('update');
            Route::put('/{user}/password', 'resetPassword')->name('password.reset');
            Route::patch('/{user}/activate', 'activate')->name('activate');
            Route::patch('/{user}/deactivate', 'deactivate')->name('deactivate');
            Route::delete('/{user}', 'destroy')->name('destroy');
        });

    Route::prefix('audit-logs')
        ->name('audit-logs.')
        ->middleware('permission:audit_logs.view')
        ->group(function (): void {
            Route::get('/', [AuditLogController::class, 'index'])->name('index');
            Route::get('/{log}', [AuditLogController::class, 'show'])->name('show');
        });

    Route::prefix('settings')
        ->name('settings.')
        ->group(function (): void {
            Route::get('/', [SiteSettingController::class, 'index'])
                ->middleware('permission:settings.view,settings.edit')
                ->name('index');
            Route::put('/', [SiteSettingController::class, 'update'])
                ->middleware('permission:settings.edit')
                ->name('update');
        });

    Route::get('/backups/download', [BackupController::class, 'download'])
        ->middleware(['can:manage-admin-accounts', 'throttle:3,60'])
        ->name('backups.download');

    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::get('/notifications/summary', [NotificationController::class, 'summary'])
        ->name('notifications.summary');
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'read'])
        ->name('notifications.read');
    Route::post('/notifications/read-all', [NotificationController::class, 'readAll'])
        ->name('notifications.read-all');

    Route::prefix('comments')
        ->name('comments.')
        ->group(function (): void {
            Route::get('/', [CommentModerationController::class, 'index'])
                ->middleware('permission:comments.view,comments.moderate')
                ->name('index');
            Route::patch('/{comment}', [CommentModerationController::class, 'update'])
                ->middleware('permission:comments.moderate')
                ->name('update');
            Route::post('/bulk', [CommentModerationController::class, 'bulk'])
                ->middleware('permission:comments.moderate')
                ->name('bulk');
        });

    Route::prefix('newsletter')->name('newsletter.')->group(function (): void {
        Route::get('/', [NewsletterSubscriberController::class, 'index'])
            ->middleware('permission:newsletter.view,newsletter.export')
            ->name('index');
        Route::get('/export', [NewsletterSubscriberController::class, 'download'])
            ->middleware('permission:newsletter.export')
            ->name('export');
    });

    Route::get('/analytics', AnalyticsController::class)
        ->middleware('permission:analytics.view')
        ->name('analytics.index');

    Route::get('/advertising', [AdvertisingController::class, 'index'])
        ->middleware('permission:advertising.view,advertising.create,advertising.edit,advertising.delete')
        ->name('advertising.index');

    Route::prefix('ad-campaigns')->name('ad-campaigns.')->group(function (): void {
        Route::post('/', [AdvertisingController::class, 'storeCampaign'])
            ->middleware('permission:advertising.create')->name('store');
        Route::put('/{campaign}', [AdvertisingController::class, 'updateCampaign'])
            ->middleware('permission:advertising.edit')->name('update');
        Route::delete('/{campaign}', [AdvertisingController::class, 'destroyCampaign'])
            ->middleware('permission:advertising.delete')->name('destroy');
    });

    Route::prefix('ad-networks')->name('ad-networks.')->group(function (): void {
        Route::post('/', [AdvertisingController::class, 'storeNetwork'])
            ->middleware('permission:advertising.create')->name('store');
        Route::put('/{network}', [AdvertisingController::class, 'updateNetwork'])
            ->middleware('permission:advertising.edit')->name('update');
        Route::delete('/{network}', [AdvertisingController::class, 'destroyNetwork'])
            ->middleware('permission:advertising.delete')->name('destroy');
    });

    Route::prefix('advertisements')->name('advertisements.')->group(function (): void {
        Route::post('/', [AdvertisingController::class, 'storeAdvertisement'])
            ->middleware('permission:advertising.create')->name('store');
        Route::put('/{advertisement}', [AdvertisingController::class, 'updateAdvertisement'])
            ->middleware('permission:advertising.edit')->name('update');
        Route::delete('/{advertisement}', [AdvertisingController::class, 'destroyAdvertisement'])
            ->middleware('permission:advertising.delete')->name('destroy');
    });

    Route::prefix('ad-placements')->name('ad-placements.')->group(function (): void {
        Route::post('/', [AdvertisingController::class, 'storePlacement'])
            ->middleware('permission:advertising.create')->name('store');
        Route::put('/{placement}', [AdvertisingController::class, 'updatePlacement'])
            ->middleware('permission:advertising.edit')->name('update');
        Route::delete('/{placement}', [AdvertisingController::class, 'destroyPlacement'])
            ->middleware('permission:advertising.delete')->name('destroy');
    });

    Route::get('/categories/tree', CategoryTreeController::class)
        ->middleware('permission:articles.create,articles.edit,galleries.create,galleries.edit,categories.create,categories.edit')
        ->name('categories.tree');
    Route::get('/tags/search', TagSearchController::class)
        ->middleware('permission:articles.create,articles.edit,tags.view')
        ->name('tags.search');
    Route::get('/contributors/search', ContributorSearchController::class)
        ->middleware('permission:articles.create,articles.edit,contributors.view')
        ->name('contributors.search');
    Route::get('/media/picker', MediaPickerController::class)
        ->middleware('permission:media.view,media.upload,articles.create,articles.edit,galleries.create,galleries.edit,contributors.create,contributors.edit,categories.create,categories.edit,settings.edit,advertising.create,advertising.edit,videos.create,videos.edit')
        ->name('media.picker');
    Route::post('/slugs/transliterate', [SlugController::class, 'transliterate'])
        ->middleware('permission:articles.create,articles.edit')
        ->name('slugs.transliterate');
    Route::post('/external-videos/resolve', ExternalVideoResolveController::class)
        ->middleware('permission:articles.create,articles.edit,videos.create,videos.edit')
        ->name('external-videos.resolve');

    Route::prefix('galleries')
        ->name('galleries.')
        ->group(function (): void {
            Route::get('/', [GalleryController::class, 'index'])
                ->middleware('permission:galleries.view,galleries.create,galleries.edit,galleries.delete,galleries.publish,galleries.archive,galleries.items.add,galleries.items.edit,galleries.items.remove,galleries.items.reorder')->name('index');
            Route::get('/create', [GalleryController::class, 'create'])
                ->middleware('permission:galleries.create')->name('create');
            Route::post('/', [GalleryController::class, 'store'])
                ->middleware('permission:galleries.create')->name('store');
            Route::get('/{gallery}/edit', [GalleryController::class, 'edit'])
                ->middleware('permission:galleries.edit')->name('edit');
            Route::put('/{gallery}', [GalleryController::class, 'update'])
                ->middleware('permission:galleries.edit')->name('update');
            Route::delete('/{gallery}', [GalleryController::class, 'destroy'])
                ->middleware('permission:galleries.delete')->name('destroy');
            Route::post('/{gallery}/items', [GalleryItemsController::class, 'store'])
                ->middleware('permission:galleries.items.add')->name('items.store');
            Route::post('/{gallery}/items/reorder', [GalleryItemsController::class, 'reorder'])
                ->middleware('permission:galleries.items.reorder')
                ->name('items.reorder');
            Route::patch('/{gallery}/items/{item}', [GalleryItemsController::class, 'update'])
                ->middleware('permission:galleries.items.edit')
                ->name('items.update');
            Route::delete('/{gallery}/items/{item}', [GalleryItemsController::class, 'destroy'])
                ->middleware('permission:galleries.items.remove')
                ->name('items.destroy');
            Route::post('/{gallery}/publish', [GalleryStatusController::class, 'publish'])
                ->middleware('permission:galleries.publish')->name('publish');
            Route::post('/{gallery}/archive', [GalleryStatusController::class, 'archive'])
                ->middleware('permission:galleries.archive')->name('archive');
        });

    Route::prefix('external-videos')
        ->name('external-videos.')
        ->group(function (): void {
            Route::get('/', [ExternalVideoController::class, 'index'])
                ->middleware('permission:videos.view,videos.create,videos.edit,videos.delete')->name('index');
            Route::post('/', [ExternalVideoController::class, 'store'])
                ->middleware('permission:videos.create')->name('store');
            Route::put('/{externalVideo}', [ExternalVideoController::class, 'update'])
                ->middleware('permission:videos.edit')->name('update');
            Route::delete('/{externalVideo}', [ExternalVideoController::class, 'destroy'])
                ->middleware('permission:videos.delete')->name('destroy');
        });
    Route::get('/articles/search-published', PublishedArticleSearchController::class)
        ->middleware('permission:homepage.items.add,homepage.items.edit,breaking_news.create,breaking_news.edit')
        ->name('articles.search-published');

    Route::prefix('homepage')->name('homepage.')->group(function (): void {
        Route::get('/', [HomepageController::class, 'index'])
            ->middleware('permission:homepage.view,homepage.sections.create,homepage.sections.edit,homepage.sections.delete,homepage.sections.reorder,homepage.items.add,homepage.items.edit,homepage.items.remove,homepage.items.reorder')->name('index');
    });
    Route::prefix('homepage-sections')->name('homepage-sections.')->group(function (): void {
        Route::post('/reorder', [HomepageSectionController::class, 'reorder'])
            ->middleware('permission:homepage.sections.reorder')
            ->name('reorder');
        Route::post('/', [HomepageSectionController::class, 'store'])
            ->middleware('permission:homepage.sections.create')->name('store');
        Route::put('/{section}', [HomepageSectionController::class, 'update'])
            ->middleware('permission:homepage.sections.edit')->name('update');
        Route::delete('/{section}', [HomepageSectionController::class, 'destroy'])
            ->middleware('permission:homepage.sections.delete')->name('destroy');
        Route::post('/{section}/items/reorder', [HomepageItemController::class, 'reorder'])
            ->middleware('permission:homepage.items.reorder')->name('items.reorder');
        Route::post('/{section}/items', [HomepageItemController::class, 'store'])
            ->middleware('permission:homepage.items.add')->name('items.store');
    });
    Route::prefix('homepage-items')->name('homepage-items.')->group(function (): void {
        Route::patch('/{item}', [HomepageItemController::class, 'update'])
            ->middleware('permission:homepage.items.edit')->name('update');
        Route::delete('/{item}', [HomepageItemController::class, 'destroy'])
            ->middleware('permission:homepage.items.remove')->name('destroy');
    });

    Route::prefix('breaking-news')
        ->name('breaking-news.')
        ->group(function (): void {
            Route::get('/', [AdminBreakingNewsController::class, 'index'])
                ->middleware('permission:breaking_news.view,breaking_news.create,breaking_news.edit,breaking_news.delete,breaking_news.reorder')->name('index');
            Route::post('/', [AdminBreakingNewsController::class, 'store'])
                ->middleware('permission:breaking_news.create')->name('store');
            Route::put('/{breakingNews}', [AdminBreakingNewsController::class, 'update'])
                ->middleware('permission:breaking_news.edit')->name('update');
            Route::delete('/{breakingNews}', [AdminBreakingNewsController::class, 'destroy'])
                ->middleware('permission:breaking_news.delete')->name('destroy');
            Route::post('/reorder', [AdminBreakingNewsController::class, 'reorder'])
                ->middleware('permission:breaking_news.reorder')->name('reorder');
        });

    Route::prefix('notice-strips')
        ->name('notice-strips.')
        ->controller(NoticeStripController::class)
        ->group(function (): void {
            Route::get('/', 'index')
                ->middleware('permission:notice_strips.view,notice_strips.create,notice_strips.edit,notice_strips.delete,notice_strips.toggle,notice_strips.reorder')
                ->name('index');
            Route::get('/create', 'create')->middleware('permission:notice_strips.create')->name('create');
            Route::post('/', 'store')->middleware('permission:notice_strips.create')->name('store');
            Route::get('/{noticeStrip}/edit', 'edit')->middleware('permission:notice_strips.edit')->name('edit');
            Route::put('/{noticeStrip}', 'update')->middleware('permission:notice_strips.edit')->name('update');
            Route::patch('/{noticeStrip}/toggle', 'toggle')
                ->middleware('permission:notice_strips.toggle')->name('toggle');
            Route::delete('/{noticeStrip}', 'destroy')->middleware('permission:notice_strips.delete')->name('destroy');
            Route::post('/reorder', 'reorder')->middleware('permission:notice_strips.reorder')->name('reorder');
        });

    Route::get('/media', [MediaController::class, 'index'])
        ->middleware('permission:media.view,media.upload,media.edit,media.delete')
        ->name('media.index');
    Route::post('/media', [MediaController::class, 'store'])
        ->middleware('permission:media.upload')
        ->name('media.store');
    Route::prefix('media/uploads')
        ->name('media.uploads.')
        ->middleware('permission:media.upload')
        ->group(function (): void {
            Route::post('/', [MediaUploadController::class, 'store'])
                ->middleware('throttle:60,1')
                ->name('init');
            Route::put('/{upload}/chunks/{index}', [MediaUploadController::class, 'chunk'])
                ->whereNumber('index')
                ->middleware('throttle:1200,1')
                ->name('chunk');
            Route::get('/{upload}', [MediaUploadController::class, 'show'])
                ->middleware('throttle:1200,1')
                ->name('show');
            Route::post('/{upload}/complete', [MediaUploadController::class, 'complete'])
                ->middleware('throttle:60,1')
                ->name('complete');
            Route::delete('/{upload}', [MediaUploadController::class, 'destroy'])
                ->middleware('throttle:60,1')
                ->name('destroy');
        });
    Route::put('/media/{media}', [MediaController::class, 'update'])
        ->middleware('permission:media.edit')
        ->name('media.update');
    Route::delete('/media/{media}', [MediaController::class, 'destroy'])
        ->middleware('permission:media.delete')
        ->name('media.destroy');

    Route::prefix('articles')->name('articles.')->group(function (): void {
        Route::post('/direct', [DirectArticleController::class, 'store'])
            ->middleware('permission:articles.create')
            ->name('direct.store');
        Route::put('/{article}/direct', [DirectArticleController::class, 'update'])
            ->middleware('permission:articles.edit')
            ->name('direct.update');
        Route::post('/{article}/repost', [DirectArticleController::class, 'repost'])
            ->middleware('permission:articles.archive')
            ->name('repost');
        Route::post('/{article}/publish-now', [DirectArticleController::class, 'publishNow'])
            ->middleware('permission:articles.edit')
            ->name('publish-now');
        Route::get('/', [ArticleController::class, 'index'])
            ->middleware('permission:articles.view,articles.create,articles.edit,articles.archive,articles.correct,articles.delete')
            ->name('index');
        Route::get('/create', [ArticleController::class, 'create'])
            ->middleware('permission:articles.create')
            ->name('create');
        Route::get('/{article}/edit', [ArticleController::class, 'edit'])
            ->middleware('permission:articles.edit')
            ->name('edit');
        Route::post('/{article}/corrections', [CorrectionController::class, 'store'])
            ->middleware('permission:articles.correct')
            ->name('corrections.store');
        Route::delete('/{article}', [DeletedArticleController::class, 'destroy'])
            ->middleware('permission:articles.delete')
            ->name('destroy');
        Route::post('/{article}/restore-deleted', [DeletedArticleController::class, 'restore'])
            ->middleware('permission:articles.delete')
            ->name('restore-deleted');
        Route::get('/{article}', [ArticleController::class, 'show'])
            ->middleware('permission:articles.view,articles.edit,articles.archive,articles.correct')
            ->name('show');
        Route::post('/{article}/archive', [ArticlePublishController::class, 'archive'])
            ->middleware('permission:articles.archive')
            ->name('archive');
    });

    Route::prefix('contributors')
        ->name('contributors.')
        ->group(function (): void {
            Route::get('/', [ContributorController::class, 'index'])
                ->middleware('permission:contributors.view,contributors.create,contributors.edit,contributors.delete')->name('index');
            Route::get('/create', [ContributorController::class, 'create'])
                ->middleware('permission:contributors.create')->name('create');
            Route::post('/', [ContributorController::class, 'store'])
                ->middleware('permission:contributors.create')->name('store');
            Route::get('/{contributor}/edit', [ContributorController::class, 'edit'])
                ->middleware('permission:contributors.edit')->name('edit');
            Route::put('/{contributor}', [ContributorController::class, 'update'])
                ->middleware('permission:contributors.edit')->name('update');
            Route::delete('/{contributor}', [ContributorController::class, 'destroy'])
                ->middleware('permission:contributors.delete')->name('destroy');
        });

    Route::prefix('categories')->name('categories.')->group(function (): void {
        Route::get('/', [CategoryController::class, 'index'])
            ->middleware('permission:categories.view,categories.create,categories.edit,categories.delete,categories.reorder')->name('index');
        Route::get('/create', [CategoryController::class, 'create'])
            ->middleware('permission:categories.create')->name('create');
        Route::post('/', [CategoryController::class, 'store'])
            ->middleware('permission:categories.create')->name('store');
        Route::post('/reorder', [CategoryOrderController::class, 'store'])
            ->middleware('permission:categories.reorder')->name('reorder');
        Route::get('/{category}/edit', [CategoryController::class, 'edit'])
            ->middleware('permission:categories.edit')->name('edit');
        Route::put('/{category}', [CategoryController::class, 'update'])
            ->middleware('permission:categories.edit')->name('update');
        Route::delete('/{category}', [CategoryController::class, 'destroy'])
            ->middleware('permission:categories.delete')->name('destroy');
    });

    Route::prefix('tags')->name('tags.')->group(function (): void {
        Route::get('/', [TagController::class, 'index'])
            ->middleware('permission:tags.view,tags.create,tags.edit,tags.delete')->name('index');
        Route::post('/', [TagController::class, 'store'])
            ->middleware('permission:tags.create')->name('store');
        Route::put('/{tag}', [TagController::class, 'update'])
            ->middleware('permission:tags.edit')->name('update');
        Route::delete('/{tag}', [TagController::class, 'destroy'])
            ->middleware('permission:tags.delete')->name('destroy');
    });

    Route::get('/personal-settings', [ProfileController::class, 'edit'])
        ->name('personal-settings.index');
    Route::get('/settings/profile', static fn () => redirect('/admin/personal-settings'))
        ->name('settings.profile.edit');
    Route::patch('/settings/profile', [ProfileController::class, 'update'])->name('settings.profile.update');

    Route::get('/settings/password', static fn () => redirect('/admin/personal-settings'))
        ->name('settings.password.edit');
    Route::put('/settings/password', [PasswordController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('settings.password.update');

    Route::get('/settings/appearance', static fn () => redirect('/admin/personal-settings'))
        ->name('settings.appearance.edit');

    Route::get('/_kit', static function (Request $request) {
        abort_unless(app()->isLocal(), 404);

        return Inertia::render('admin/_kit', [
            'sortableOrder' => $request->session()->get(
                'admin_ui_kit_sortable_order',
                ['lead', 'latest', 'sports'],
            ),
        ]);
    })->name('_kit');
    Route::post('/_kit/reorder', static function (Request $request) {
        abort_unless(app()->isLocal(), 404);

        $validated = $request->validate([
            'order' => ['required', 'array', 'size:3'],
            'order.*' => ['required', 'string', 'distinct', 'in:lead,latest,sports'],
        ]);

        $request->session()->put('admin_ui_kit_sortable_order', $validated['order']);

        return to_route('admin._kit')->with('success', 'পুনর্বিন্যাসের ডেমো অনুরোধ গ্রহণ করা হয়েছে।');
    })->name('_kit.reorder');
});

Route::patch('/locale', LocaleController::class)->name('locale.update');
