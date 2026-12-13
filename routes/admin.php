<?php

use App\Domains\Advertising\Http\Controllers\Admin\AdvertisingController;
use App\Domains\Analytics\Http\Controllers\Admin\AnalyticsController;
use App\Domains\Audit\Http\Controllers\Admin\AuditLogController;
use App\Domains\BreakingNews\Http\Controllers\Admin\BreakingNewsController as AdminBreakingNewsController;
use App\Domains\Contributors\Http\Controllers\Admin\ContributorController;
use App\Domains\Contributors\Http\Controllers\Admin\ContributorSearchController;
use App\Domains\Editorial\Http\Controllers\Admin\ArticleAutosaveController;
use App\Domains\Editorial\Http\Controllers\Admin\ArticleController;
use App\Domains\Editorial\Http\Controllers\Admin\ArticlePublishController;
use App\Domains\Editorial\Http\Controllers\Admin\ArticleRevisionController;
use App\Domains\Editorial\Http\Controllers\Admin\ArticleWorkflowController;
use App\Domains\Editorial\Http\Controllers\Admin\CorrectionController;
use App\Domains\Editorial\Http\Controllers\Admin\DashboardController;
use App\Domains\Editorial\Http\Controllers\Admin\PublishedEditController;
use App\Domains\Editorial\Http\Controllers\Admin\ReviewQueueController;
use App\Domains\Editorial\Http\Controllers\Admin\SlugController;
use App\Domains\Engagement\Http\Controllers\Admin\CommentModerationController;
use App\Domains\Engagement\Http\Controllers\Admin\NewsletterSubscriberController;
use App\Domains\Homepage\Http\Controllers\Admin\HomepageController;
use App\Domains\Homepage\Http\Controllers\Admin\HomepageItemController;
use App\Domains\Homepage\Http\Controllers\Admin\HomepageSectionController;
use App\Domains\Homepage\Http\Controllers\Admin\PublishedArticleSearchController;
use App\Domains\Identity\Http\Controllers\Admin\LocaleController;
use App\Domains\Identity\Http\Controllers\Admin\RoleController;
use App\Domains\Identity\Http\Controllers\Admin\UserController;
use App\Domains\Identity\Http\Controllers\Admin\UserStatusController;
use App\Domains\Media\Http\Controllers\Admin\ExternalVideoController;
use App\Domains\Media\Http\Controllers\Admin\ExternalVideoResolveController;
use App\Domains\Media\Http\Controllers\Admin\GalleryController;
use App\Domains\Media\Http\Controllers\Admin\GalleryItemsController;
use App\Domains\Media\Http\Controllers\Admin\GalleryStatusController;
use App\Domains\Media\Http\Controllers\Admin\MediaController;
use App\Domains\Media\Http\Controllers\Admin\MediaPickerController;
use App\Domains\NoticeStrip\Http\Controllers\Admin\NoticeStripController;
use App\Domains\Notifications\Http\Controllers\Admin\NotificationController;
use App\Domains\Settings\Http\Controllers\Admin\SiteSettingController;
use App\Domains\Taxonomy\Http\Controllers\Admin\CategoryController;
use App\Domains\Taxonomy\Http\Controllers\Admin\CategoryOrderController;
use App\Domains\Taxonomy\Http\Controllers\Admin\CategoryTreeController;
use App\Domains\Taxonomy\Http\Controllers\Admin\TagController;
use App\Domains\Taxonomy\Http\Controllers\Admin\TagSearchController;
use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SecurityController;
use App\Http\Middleware\EnsureStaffEmailIsVerified;
use App\Http\Middleware\EnsureStaffIsActive;
use Illuminate\Auth\Middleware\RequirePassword;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::patch('/locale', LocaleController::class)->name('locale.update');

Route::middleware([EnsureStaffIsActive::class, 'auth', EnsureStaffEmailIsVerified::class])->group(function (): void {
    Route::get('/', DashboardController::class)->name('dashboard');

    Route::middleware('can:audit_logs.view')
        ->prefix('audit-logs')
        ->name('audit-logs.')
        ->group(function (): void {
            Route::get('/', [AuditLogController::class, 'index'])->name('index');
            Route::get('/{log}', [AuditLogController::class, 'show'])->name('show');
        });

    Route::middleware('can:settings.manage')
        ->prefix('settings')
        ->name('settings.')
        ->group(function (): void {
            Route::get('/', [SiteSettingController::class, 'index'])->name('index');
            Route::put('/', [SiteSettingController::class, 'update'])->name('update');
        });

    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::get('/notifications/summary', [NotificationController::class, 'summary'])
        ->name('notifications.summary');
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'read'])
        ->name('notifications.read');
    Route::post('/notifications/read-all', [NotificationController::class, 'readAll'])
        ->name('notifications.read-all');

    Route::middleware('can:comments.moderate')
        ->prefix('comments')
        ->name('comments.')
        ->group(function (): void {
            Route::get('/', [CommentModerationController::class, 'index'])->name('index');
            Route::patch('/{comment}', [CommentModerationController::class, 'update'])->name('update');
            Route::post('/bulk', [CommentModerationController::class, 'bulk'])->name('bulk');
        });

    Route::middleware('can:settings.manage')
        ->prefix('newsletter')
        ->name('newsletter.')
        ->group(function (): void {
            Route::get('/export', [NewsletterSubscriberController::class, 'download'])->name('export');
            Route::get('/', [NewsletterSubscriberController::class, 'index'])->name('index');
        });

    Route::middleware('can:analytics.view')
        ->get('/analytics', AnalyticsController::class)
        ->name('analytics.index');

    Route::middleware('can:advertisements.manage')
        ->group(function (): void {
            Route::get('/advertising', [AdvertisingController::class, 'index'])->name('advertising.index');

            Route::prefix('ad-campaigns')->name('ad-campaigns.')->group(function (): void {
                Route::post('/', [AdvertisingController::class, 'storeCampaign'])->name('store');
                Route::put('/{campaign}', [AdvertisingController::class, 'updateCampaign'])->name('update');
                Route::delete('/{campaign}', [AdvertisingController::class, 'destroyCampaign'])->name('destroy');
            });

            Route::prefix('ad-networks')->name('ad-networks.')->group(function (): void {
                Route::post('/', [AdvertisingController::class, 'storeNetwork'])->name('store');
                Route::put('/{network}', [AdvertisingController::class, 'updateNetwork'])->name('update');
                Route::delete('/{network}', [AdvertisingController::class, 'destroyNetwork'])->name('destroy');
            });

            Route::prefix('advertisements')->name('advertisements.')->group(function (): void {
                Route::post('/', [AdvertisingController::class, 'storeAdvertisement'])->name('store');
                Route::put('/{advertisement}', [AdvertisingController::class, 'updateAdvertisement'])->name('update');
                Route::delete('/{advertisement}', [AdvertisingController::class, 'destroyAdvertisement'])->name('destroy');
            });

            Route::prefix('ad-placements')->name('ad-placements.')->group(function (): void {
                Route::post('/', [AdvertisingController::class, 'storePlacement'])->name('store');
                Route::put('/{placement}', [AdvertisingController::class, 'updatePlacement'])->name('update');
                Route::delete('/{placement}', [AdvertisingController::class, 'destroyPlacement'])->name('destroy');
            });
        });

    Route::get('/categories/tree', CategoryTreeController::class)->name('categories.tree');
    Route::get('/tags/search', TagSearchController::class)->name('tags.search');
    Route::get('/contributors/search', ContributorSearchController::class)
        ->middleware('can:articles.create')
        ->name('contributors.search');
    Route::get('/media/picker', MediaPickerController::class)->name('media.picker');
    Route::middleware('can:articles.create')
        ->post('/slugs/transliterate', [SlugController::class, 'transliterate'])
        ->name('slugs.transliterate');
    Route::post('/external-videos/resolve', ExternalVideoResolveController::class)
        ->name('external-videos.resolve');

    Route::middleware('can:galleries.manage')
        ->prefix('galleries')
        ->name('galleries.')
        ->group(function (): void {
            Route::get('/', [GalleryController::class, 'index'])->name('index');
            Route::get('/create', [GalleryController::class, 'create'])->name('create');
            Route::post('/', [GalleryController::class, 'store'])->name('store');
            Route::get('/{gallery}/edit', [GalleryController::class, 'edit'])->name('edit');
            Route::put('/{gallery}', [GalleryController::class, 'update'])->name('update');
            Route::delete('/{gallery}', [GalleryController::class, 'destroy'])->name('destroy');
            Route::post('/{gallery}/items', [GalleryItemsController::class, 'store'])->name('items.store');
            Route::post('/{gallery}/items/reorder', [GalleryItemsController::class, 'reorder'])
                ->name('items.reorder');
            Route::patch('/{gallery}/items/{item}', [GalleryItemsController::class, 'update'])
                ->name('items.update');
            Route::delete('/{gallery}/items/{item}', [GalleryItemsController::class, 'destroy'])
                ->name('items.destroy');
            Route::post('/{gallery}/publish', [GalleryStatusController::class, 'publish'])->name('publish');
            Route::post('/{gallery}/archive', [GalleryStatusController::class, 'archive'])->name('archive');
        });

    Route::middleware('can:videos.manage')
        ->prefix('external-videos')
        ->name('external-videos.')
        ->group(function (): void {
            Route::get('/', [ExternalVideoController::class, 'index'])->name('index');
            Route::post('/', [ExternalVideoController::class, 'store'])->name('store');
            Route::put('/{externalVideo}', [ExternalVideoController::class, 'update'])->name('update');
            Route::delete('/{externalVideo}', [ExternalVideoController::class, 'destroy'])->name('destroy');
        });
    Route::get('/review', [ReviewQueueController::class, 'index'])->name('review.index');
    Route::get('/articles/search-published', PublishedArticleSearchController::class)
        ->name('articles.search-published');

    Route::middleware('can:homepage.manage')->group(function (): void {
        Route::get('/homepage', [HomepageController::class, 'index'])->name('homepage.index');

        Route::post('/homepage-sections/reorder', [HomepageSectionController::class, 'reorder'])
            ->name('homepage-sections.reorder');
        Route::post('/homepage-sections', [HomepageSectionController::class, 'store'])
            ->name('homepage-sections.store');
        Route::put('/homepage-sections/{section}', [HomepageSectionController::class, 'update'])
            ->name('homepage-sections.update');
        Route::delete('/homepage-sections/{section}', [HomepageSectionController::class, 'destroy'])
            ->name('homepage-sections.destroy');

        Route::post('/homepage-sections/{section}/items/reorder', [HomepageItemController::class, 'reorder'])
            ->name('homepage-sections.items.reorder');
        Route::post('/homepage-sections/{section}/items', [HomepageItemController::class, 'store'])
            ->name('homepage-sections.items.store');
        Route::patch('/homepage-items/{item}', [HomepageItemController::class, 'update'])
            ->name('homepage-items.update');
        Route::delete('/homepage-items/{item}', [HomepageItemController::class, 'destroy'])
            ->name('homepage-items.destroy');
    });

    Route::middleware('can:breaking_news.manage')
        ->prefix('breaking-news')
        ->name('breaking-news.')
        ->group(function (): void {
            Route::get('/', [AdminBreakingNewsController::class, 'index'])->name('index');
            Route::post('/', [AdminBreakingNewsController::class, 'store'])->name('store');
            Route::put('/{breakingNews}', [AdminBreakingNewsController::class, 'update'])->name('update');
            Route::delete('/{breakingNews}', [AdminBreakingNewsController::class, 'destroy'])->name('destroy');
            Route::post('/reorder', [AdminBreakingNewsController::class, 'reorder'])->name('reorder');
        });

    Route::middleware('can:notice_strips.manage')
        ->prefix('notice-strips')
        ->name('notice-strips.')
        ->controller(NoticeStripController::class)
        ->group(function (): void {
            Route::get('/', 'index')->name('index');
            Route::get('/create', 'create')->name('create');
            Route::post('/', 'store')->name('store');
            Route::get('/{noticeStrip}/edit', 'edit')->name('edit');
            Route::put('/{noticeStrip}', 'update')->name('update');
            Route::patch('/{noticeStrip}/toggle', 'toggle')->name('toggle');
            Route::delete('/{noticeStrip}', 'destroy')->name('destroy');
            Route::post('/reorder', 'reorder')->name('reorder');
        });

    Route::get('/media', [MediaController::class, 'index'])->name('media.index');
    Route::middleware('can:media.upload')
        ->post('/media', [MediaController::class, 'store'])
        ->name('media.store');
    Route::put('/media/{media}', [MediaController::class, 'update'])->name('media.update');
    Route::middleware('can:media.delete')
        ->delete('/media/{media}', [MediaController::class, 'destroy'])
        ->name('media.destroy');

    Route::prefix('articles')->name('articles.')->group(function (): void {
        Route::get('/', [ArticleController::class, 'index'])->name('index');
        Route::middleware('can:articles.create')
            ->get('/create', [ArticleController::class, 'create'])
            ->name('create');
        Route::post('/', [ArticleController::class, 'store'])->name('store');
        Route::get('/{article}/edit', [ArticleController::class, 'edit'])
            ->middleware('can:update,article')
            ->name('edit');
        Route::put('/{article}', [ArticleController::class, 'update'])
            ->middleware('can:update,article')
            ->name('update');
        Route::post('/{article}/autosave', ArticleAutosaveController::class)
            ->middleware('can:update,article')
            ->name('autosave');
        Route::post('/{article}/start-edit', [PublishedEditController::class, 'start'])
            ->middleware('can:startPublishedEdit,article')
            ->name('start-edit');
        Route::get('/{article}/classification-preview', [PublishedEditController::class, 'preview'])
            ->middleware('can:classifyPublishedEdit,article')
            ->name('classification-preview');
        Route::post('/{article}/classify', [PublishedEditController::class, 'classify'])
            ->middleware('can:classifyPublishedEdit,article')
            ->name('classify');
        Route::get('/{article}/revisions', [ArticleRevisionController::class, 'index'])
            ->middleware('can:view,article')
            ->name('revisions.index');
        Route::get('/{article}/revisions/compare', [ArticleRevisionController::class, 'compare'])
            ->middleware('can:view,article')
            ->name('revisions.compare');
        Route::get('/{article}/revisions/{revision}', [ArticleRevisionController::class, 'show'])
            ->middleware('can:view,article')
            ->name('revisions.show');
        Route::post('/{article}/corrections', [CorrectionController::class, 'store'])
            ->middleware('can:correct,article')
            ->name('corrections.store');
        Route::get('/{article}', [ArticleController::class, 'show'])
            ->middleware('can:view,article')
            ->name('show');
        Route::post('/{article}/submit', [ArticleWorkflowController::class, 'submit'])->name('submit');
        Route::post('/{article}/withdraw', [ArticleWorkflowController::class, 'withdraw'])->name('withdraw');
        Route::post('/{article}/claim', [ArticleWorkflowController::class, 'claim'])->name('claim');
        Route::post('/{article}/release', [ArticleWorkflowController::class, 'release'])->name('release');
        Route::post('/{article}/reassign', [ArticleWorkflowController::class, 'reassign'])->name('reassign');
        Route::post('/{article}/request-revision', [ArticleWorkflowController::class, 'requestRevision'])
            ->name('request-revision');
        Route::post('/{article}/approve', [ArticleWorkflowController::class, 'approve'])->name('approve');
        Route::post('/{article}/reject', [ArticleWorkflowController::class, 'reject'])->name('reject');
        Route::post('/{article}/reopen', [ArticleWorkflowController::class, 'reopen'])->name('reopen');
        Route::post('/{article}/publish', [ArticlePublishController::class, 'publish'])->name('publish');
        Route::post('/{article}/schedule', [ArticlePublishController::class, 'schedule'])->name('schedule');
        Route::post('/{article}/unschedule', [ArticlePublishController::class, 'unschedule'])->name('unschedule');
        Route::post('/{article}/archive', [ArticlePublishController::class, 'archive'])->name('archive');
        Route::post('/{article}/restore', [ArticlePublishController::class, 'restore'])->name('restore');
        Route::post('/{article}/invalidate-approval', [ArticlePublishController::class, 'invalidateApproval'])
            ->name('invalidate-approval');
    });

    Route::middleware('can:contributors.manage')
        ->prefix('contributors')
        ->name('contributors.')
        ->group(function (): void {
            Route::get('/', [ContributorController::class, 'index'])->name('index');
            Route::get('/create', [ContributorController::class, 'create'])->name('create');
            Route::post('/', [ContributorController::class, 'store'])->name('store');
            Route::get('/{contributor}/edit', [ContributorController::class, 'edit'])->name('edit');
            Route::put('/{contributor}', [ContributorController::class, 'update'])->name('update');
            Route::delete('/{contributor}', [ContributorController::class, 'destroy'])->name('destroy');
        });

    Route::middleware('can:categories.manage')->prefix('categories')->name('categories.')->group(function (): void {
        Route::get('/', [CategoryController::class, 'index'])->name('index');
        Route::get('/create', [CategoryController::class, 'create'])->name('create');
        Route::post('/', [CategoryController::class, 'store'])->name('store');
        Route::post('/reorder', [CategoryOrderController::class, 'store'])->name('reorder');
        Route::get('/{category}/edit', [CategoryController::class, 'edit'])->name('edit');
        Route::put('/{category}', [CategoryController::class, 'update'])->name('update');
        Route::delete('/{category}', [CategoryController::class, 'destroy'])->name('destroy');
    });

    Route::middleware('can:tags.manage')->prefix('tags')->name('tags.')->group(function (): void {
        Route::get('/', [TagController::class, 'index'])->name('index');
        Route::post('/', [TagController::class, 'store'])->name('store');
        Route::put('/{tag}', [TagController::class, 'update'])->name('update');
        Route::delete('/{tag}', [TagController::class, 'destroy'])->name('destroy');
    });

    Route::get('/settings/profile', [ProfileController::class, 'edit'])->name('settings.profile.edit');
    Route::patch('/settings/profile', [ProfileController::class, 'update'])->name('settings.profile.update');

    Route::get('/settings/security', [SecurityController::class, 'edit'])
        ->middleware(RequirePassword::class)
        ->name('settings.security.edit');
    Route::put('/settings/password', [SecurityController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('settings.password.update');

    Route::inertia('/settings/appearance', 'admin/settings/appearance')
        ->name('settings.appearance.edit');

    Route::middleware('can:users.manage')->prefix('users')->name('users.')->group(function (): void {
        Route::get('/', [UserController::class, 'index'])->name('index');
        Route::get('/create', [UserController::class, 'create'])->name('create');
        Route::post('/', [UserController::class, 'store'])->name('store');
        Route::get('/{user}/edit', [UserController::class, 'edit'])->name('edit');
        Route::put('/{user}', [UserController::class, 'update'])->name('update');
        Route::patch('/{user}/activate', [UserStatusController::class, 'activate'])->name('activate');
        Route::patch('/{user}/deactivate', [UserStatusController::class, 'deactivate'])->name('deactivate');
    });

    Route::middleware('can:roles.manage')->prefix('roles')->name('roles.')->group(function (): void {
        Route::get('/', [RoleController::class, 'index'])->name('index');
        Route::get('/{role}/edit', [RoleController::class, 'edit'])->name('edit');
        Route::put('/{role}', [RoleController::class, 'update'])->name('update');
    });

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
