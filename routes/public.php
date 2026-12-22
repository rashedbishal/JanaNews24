<?php

use App\Domains\Analytics\Http\Controllers\Public\ViewBeaconController;
use App\Domains\Analytics\Http\Middleware\VerifyBeaconOrigin;
use App\Domains\BreakingNews\Http\Controllers\Public\BreakingController;
use App\Domains\Contributors\Http\Controllers\Public\ContributorController;
use App\Domains\Editorial\Http\Controllers\Public\ArticleController;
use App\Domains\Editorial\Http\Controllers\Public\LatestController;
use App\Domains\Editorial\Http\Controllers\Public\SearchController;
use App\Domains\Editorial\Http\Controllers\Public\SearchSuggestionController;
use App\Domains\Engagement\Http\Controllers\Public\BookmarkController;
use App\Domains\Engagement\Http\Controllers\Public\CommentController;
use App\Domains\Engagement\Http\Controllers\Public\NewsletterController;
use App\Domains\Geography\Http\Controllers\Public\LocationController;
use App\Domains\Homepage\Http\Controllers\Public\HomeController;
use App\Domains\Media\Http\Controllers\Public\GalleryController;
use App\Domains\Media\Http\Controllers\Public\VideoController;
use App\Domains\Settings\Http\Controllers\Public\ContactController;
use App\Domains\Settings\Http\Controllers\Public\PageController;
use App\Domains\Settings\Http\Controllers\Public\Seo\FeedController;
use App\Domains\Settings\Http\Controllers\Public\Seo\RobotsController;
use App\Domains\Settings\Http\Controllers\Public\Seo\SitemapController;
use App\Domains\Taxonomy\Http\Controllers\Public\CategoryController;
use App\Domains\Taxonomy\Http\Controllers\Public\TagController;
use App\Http\Middleware\EnsureReaderIsVerified;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\PublicCacheHeaders;
use App\Http\Middleware\StartSessionForPublicRequests;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Route;
use Illuminate\View\Middleware\ShareErrorsFromSession;

Route::get('/', HomeController::class)->name('home');
Route::get('/sitemap.xml', [SitemapController::class, 'index'])->name('sitemap.index');
Route::get('/sitemaps/articles-{year}-{month}.xml', [SitemapController::class, 'articles'])
    ->where(['year' => '[0-9]{4}', 'month' => '0[1-9]|1[0-2]'])
    ->name('sitemap.articles');
Route::get('/sitemaps/categories.xml', [SitemapController::class, 'categories'])->name('sitemap.categories');
Route::get('/sitemaps/contributors.xml', [SitemapController::class, 'contributors'])->name('sitemap.contributors');
Route::get('/sitemap-news.xml', [SitemapController::class, 'news'])->name('sitemap.news');
Route::get('/rss/{categorySlug?}', FeedController::class)->name('rss');
Route::get('/robots.txt', RobotsController::class)->name('robots');
Route::get('/breaking', BreakingController::class)->name('breaking');
Route::get('/photos', [GalleryController::class, 'index'])->name('photos');
Route::get('/gallery/{id}/{slug?}', [GalleryController::class, 'show'])
    ->whereNumber('id')
    ->name('gallery.show');
Route::get('/video', VideoController::class)->name('videos');
Route::get('/latest', LatestController::class)->name('latest');
Route::get('/search', SearchController::class)->middleware('throttle:30,1')->name('search');
Route::get('/search/suggestions', SearchSuggestionController::class)->middleware('throttle:120,1')->name('search.suggestions');
Route::get('/category/{slug}', [CategoryController::class, 'show'])->name('categories.show');
Route::get('/tag/{slug}', [TagController::class, 'show'])->name('tags.show');
Route::get('/division/{slug}', [LocationController::class, 'division'])->name('divisions.show');
Route::get('/district/{slug}', [LocationController::class, 'district'])->name('districts.show');
Route::get('/contributor/{slug}', [ContributorController::class, 'show'])->name('contributors.show');
Route::get('/news/{id}/{slug?}', [ArticleController::class, 'show'])
    ->whereNumber('id')
    ->name('articles.show');
Route::middleware(['auth:reader', EnsureReaderIsVerified::class, 'throttle:30,1'])
    ->post('/news/{id}/bookmark', [BookmarkController::class, 'store'])
    ->whereNumber('id')
    ->name('bookmarks.store');
Route::middleware(['auth:reader', EnsureReaderIsVerified::class, 'throttle:30,1'])
    ->delete('/news/{id}/bookmark', [BookmarkController::class, 'destroy'])
    ->whereNumber('id')
    ->name('bookmarks.destroy');
Route::middleware('throttle:comments')
    ->post('/news/{id}/comments', [CommentController::class, 'store'])
    ->whereNumber('id')
    ->name('comments.store');
Route::middleware('throttle:6,1')
    ->post('/newsletter/subscribe', [NewsletterController::class, 'subscribe'])
    ->name('newsletter.subscribe');
Route::middleware('throttle:30,1')
    ->get('/newsletter/confirm/{token}', [NewsletterController::class, 'confirm'])
    ->name('newsletter.confirm');
Route::middleware('throttle:30,1')
    ->get('/newsletter/unsubscribe/{token}', [NewsletterController::class, 'unsubscribe'])
    ->name('newsletter.unsubscribe');
Route::middleware('throttle:30,1')
    ->post('/newsletter/unsubscribe/{token}', [NewsletterController::class, 'unsubscribeConfirm'])
    ->name('newsletter.unsubscribe.confirm');
Route::post('/t/v/{id}', ViewBeaconController::class)
    ->middleware(['throttle:analytics', VerifyBeaconOrigin::class])
    ->withoutMiddleware([
        HandleAppearance::class,
        HandleInertiaRequests::class,
        PublicCacheHeaders::class,
        PreventRequestForgery::class,
        ShareErrorsFromSession::class,
        StartSession::class,
        StartSessionForPublicRequests::class,
    ])
    ->whereNumber('id')
    ->name('analytics.beacon');
Route::get('/about', [PageController::class, 'show'])->defaults('page', 'about')->name('about');
Route::get('/contact', [PageController::class, 'show'])->defaults('page', 'contact')->name('contact');
Route::post('/contact', [ContactController::class, 'store'])
    ->middleware('throttle:5,1')
    ->name('contact.store');
Route::get('/privacy-policy', [PageController::class, 'show'])
    ->defaults('page', 'privacy-policy')
    ->name('privacy-policy');
Route::get('/editorial-policy', [PageController::class, 'show'])
    ->defaults('page', 'editorial-policy')
    ->name('editorial-policy');
Route::get('/pages/{page}', [PageController::class, 'show'])
    ->whereIn('page', ['about', 'editorial-policy', 'privacy-policy', 'contact'])
    ->name('pages.show');
