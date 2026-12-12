<?php

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Actions\ApproveRevision;
use App\Domains\Editorial\Actions\ClaimArticle;
use App\Domains\Editorial\Actions\CloneRevisionAsDraft;
use App\Domains\Editorial\Actions\ReassignClaim;
use App\Domains\Editorial\Actions\RejectRevision;
use App\Domains\Editorial\Actions\ReleaseClaim;
use App\Domains\Editorial\Actions\ReopenArticle;
use App\Domains\Editorial\Actions\RequestRevision;
use App\Domains\Editorial\Actions\SubmitRevision;
use App\Domains\Editorial\Actions\WithdrawSubmission;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\ChangeType;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

beforeEach(function (): void {
    $this->seed([
        PermissionSeeder::class,
        SiteSettingSeeder::class,
    ]);
});

/**
 * @param  list<string>  $permissions
 */
function workflowActor(array $permissions): User
{
    $role = Role::query()->create([
        'name' => 'workflow-'.Str::lower(Str::random(12)),
        'display_name' => 'Workflow role',
        'is_system' => false,
    ]);
    $role->permissions()->sync(
        Permission::query()->whereIn('name', $permissions)->pluck('id')->all(),
    );

    $user = User::factory()->create();
    $user->roles()->attach($role, ['assigned_at' => now()]);

    return $user;
}

function workflowArticle(User $author, ?User $bylineUser = null): Article
{
    $article = Article::factory()->create(['author_id' => $author->getKey()]);
    $contributor = Contributor::factory()->create([
        'user_id' => $bylineUser?->getKey(),
    ]);
    $category = $article->category;
    $revision = $article->currentVersion;

    $revision->fill([
        'slug' => $article->slug,
        'categories_snapshot' => [[
            'id' => (int) $category->getKey(),
            'name' => $category->name,
            'slug' => $category->slug,
            'is_primary' => true,
        ]],
        'authors_snapshot' => [[
            'contributor_id' => (int) $contributor->getKey(),
            'name' => $contributor->name,
            'slug' => $contributor->slug,
            'order' => 1,
            'contribution' => null,
        ]],
    ])->save();

    return $article->refresh();
}

function submitWorkflowArticle(Article $article, User $author): Article
{
    return app(SubmitRevision::class)->handle($article, $author);
}

test('submission freezes the draft and records one workflow row', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $this->actingAs($author);
    $article = workflowArticle($author);

    $result = submitWorkflowArticle($article, $author);
    $revision = $result->pendingRevision;

    expect($result->status)->toBe(ArticleStatus::PendingReview)
        ->and($result->pending_revision_id)->toBe($result->current_version_id)
        ->and($revision->status)->toBe(RevisionStatus::PendingReview)
        ->and($revision->submitted_at)->not->toBeNull()
        ->and($result->workflows()->count())->toBe(1)
        ->and($result->workflows()->first()->action)->toBe('submit');

    expect(fn () => app(SubmitRevision::class)->handle($result, $author))
        ->toThrow(ArticleWorkflowException::class);

    $this->post(route('admin.articles.submit', $result))
        ->assertRedirect()
        ->assertSessionHas('error');
});

test('an unclaimed submission can be withdrawn by its submitter but not after claim', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $editor = workflowActor(['articles.claim']);
    $this->actingAs($author);
    $withdrawn = submitWorkflowArticle(workflowArticle($author), $author);

    $result = app(WithdrawSubmission::class)->handle($withdrawn, $author);

    expect($result->status)->toBe(ArticleStatus::Draft)
        ->and($result->pending_revision_id)->toBeNull()
        ->and($result->currentVersion->status)->toBe(RevisionStatus::Draft)
        ->and($result->workflows()->count())->toBe(2);

    $claimed = submitWorkflowArticle(workflowArticle($author), $author);
    app(ClaimArticle::class)->handle($claimed, $editor);

    expect(fn () => app(WithdrawSubmission::class)->handle($claimed, $author))
        ->toThrow(ArticleWorkflowException::class);

    expect($claimed->workflows()->where('action', 'withdraw')->count())->toBe(0);
});

test('competing claims leave exactly one editor assigned', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $firstEditor = workflowActor(['articles.claim']);
    $secondEditor = workflowActor(['articles.claim']);
    $this->actingAs($author);
    $article = submitWorkflowArticle(workflowArticle($author), $author);

    $claimed = app(ClaimArticle::class)->handle($article, $firstEditor);

    expect($claimed->status)->toBe(ArticleStatus::InReview)
        ->and($claimed->assigned_editor_id)->toBe($firstEditor->getKey())
        ->and($claimed->claimed_at->diffInHours($claimed->review_deadline_at))->toBe(4.0)
        ->and($claimed->workflows()->where('action', 'claim')->count())->toBe(1);

    expect(fn () => app(ClaimArticle::class)->handle($article, $secondEditor))
        ->toThrow(ArticleWorkflowException::class);

    expect($article->refresh()->assigned_editor_id)->toBe($firstEditor->getKey())
        ->and($article->workflows()->where('action', 'claim')->count())->toBe(1)
        ->and($article->workflows()->count())->toBe(2);
});

test('claimant can release and a reassign editor can transfer the claim', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $claimant = workflowActor(['articles.claim']);
    $reassigner = workflowActor(['articles.reassign']);
    $newEditor = workflowActor(['articles.claim']);
    $this->actingAs($author);
    $article = submitWorkflowArticle(workflowArticle($author), $author);
    $claimed = app(ClaimArticle::class)->handle($article, $claimant);

    expect(fn () => app(ReleaseClaim::class)->handle($claimed, $newEditor))
        ->toThrow(AuthorizationException::class);

    $released = app(ReleaseClaim::class)->handle($claimed, $claimant, 'পর্যালোচনা পরে হবে');

    expect($released->status)->toBe(ArticleStatus::PendingReview)
        ->and($released->assigned_editor_id)->toBeNull()
        ->and($released->review_deadline_at)->toBeNull()
        ->and($released->workflows()->count())->toBe(3);

    $claimedAgain = app(ClaimArticle::class)->handle($released, $claimant);
    $reassigned = app(ReassignClaim::class)->handle(
        $claimedAgain,
        $reassigner,
        $newEditor,
        'অন্য সম্পাদককে দেওয়া হয়েছে',
    );

    expect($reassigned->status)->toBe(ArticleStatus::InReview)
        ->and($reassigned->assigned_editor_id)->toBe($newEditor->getKey())
        ->and($reassigned->workflows()->count())->toBe(5)
        ->and($reassigned->workflows()->where('action', 'reassign')->count())->toBe(1)
        ->and($reassigned->workflows()->where('action', 'reassign')->value('remarks'))
        ->toBe('অন্য সম্পাদককে দেওয়া হয়েছে');
});

test('requesting revision rejects the submitted version and clones its content for the author', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $reviewer = workflowActor(['articles.claim', 'articles.review']);
    $this->actingAs($author);
    $article = submitWorkflowArticle(workflowArticle($author), $author);
    $submittedRevisionId = (int) $article->pending_revision_id;
    $originalAuthorsSnapshot = $article->pendingRevision->authors_snapshot;
    $claimed = app(ClaimArticle::class)->handle($article, $reviewer);

    $returned = app(RequestRevision::class)->handle($claimed, $reviewer, 'আরও তথ্য যোগ করুন।');
    $draft = $returned->currentVersion;

    expect($returned->status)->toBe(ArticleStatus::RevisionRequested)
        ->and($returned->pending_revision_id)->toBeNull()
        ->and($returned->assigned_editor_id)->toBeNull()
        ->and($returned->workflows()->count())->toBe(3)
        ->and($returned->workflows()->latest('id')->value('revision_id'))->toBe($submittedRevisionId)
        ->and($draft->version_number)->toBe(2)
        ->and($draft->based_on_revision_id)->toBe($submittedRevisionId)
        ->and($draft->status)->toBe(RevisionStatus::Draft)
        ->and($draft->change_type)->toBe(ChangeType::Initial)
        ->and($draft->authors_snapshot)->toBe($originalAuthorsSnapshot)
        ->and($article->revisions()->where('status', RevisionStatus::Rejected->value)->count())->toBe(1);

    $resubmitted = app(SubmitRevision::class)->handle($returned, $author);

    expect($resubmitted->status)->toBe(ArticleStatus::PendingReview)
        ->and($resubmitted->pending_revision_id)->toBe($draft->getKey())
        ->and($resubmitted->workflows()->count())->toBe(4);
});

test('approval requires an eligible claimant and rejects authors and linked byline users', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $authorReviewer = workflowActor([
        'articles.submit',
        'articles.edit_own',
        'articles.claim',
        'articles.approve',
    ]);
    $this->actingAs($author);
    $article = submitWorkflowArticle(workflowArticle($authorReviewer), $authorReviewer);
    $claimedByAuthor = app(ClaimArticle::class)->handle($article, $authorReviewer);

    expect(fn () => app(ApproveRevision::class)->handle($claimedByAuthor, $authorReviewer))
        ->toThrow(AuthorizationException::class);
    expect($article->workflows()->where('action', 'approve')->count())->toBe(0);

    $bylineReviewer = workflowActor(['articles.claim', 'articles.approve']);
    $bylinedArticle = submitWorkflowArticle(
        workflowArticle($author, $bylineReviewer),
        $author,
    );
    $claimedByByline = app(ClaimArticle::class)->handle($bylinedArticle, $bylineReviewer);

    expect(fn () => app(ApproveRevision::class)->handle($claimedByByline, $bylineReviewer))
        ->toThrow(AuthorizationException::class);
    expect($bylinedArticle->workflows()->where('action', 'approve')->count())->toBe(0);
});

test('sub-editors can claim and request revisions but cannot approve', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $subEditor = workflowActor(['articles.claim', 'articles.review']);
    $this->actingAs($author);
    $article = submitWorkflowArticle(workflowArticle($author), $author);
    $claimed = app(ClaimArticle::class)->handle($article, $subEditor);

    expect(fn () => app(ApproveRevision::class)->handle($claimed, $subEditor))
        ->toThrow(AuthorizationException::class);

    $returned = app(RequestRevision::class)->handle($claimed, $subEditor, 'সংশোধন করুন।');

    expect($returned->status)->toBe(ArticleStatus::RevisionRequested)
        ->and($returned->workflows()->count())->toBe(3)
        ->and($returned->workflows()->where('action', 'request_revision')->count())->toBe(1);
});

test('an eligible claimant can approve and the approval is audited once', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $editor = workflowActor(['articles.claim', 'articles.approve']);
    $this->actingAs($author);
    $article = submitWorkflowArticle(workflowArticle($author), $author);
    $claimed = app(ClaimArticle::class)->handle($article, $editor);

    $approved = app(ApproveRevision::class)->handle($claimed, $editor, 'তথ্য যাচাই হয়েছে।');

    expect($approved->status)->toBe(ArticleStatus::Approved)
        ->and($approved->pending_revision_id)->toBe($approved->current_version_id)
        ->and($approved->pendingRevision->status)->toBe(RevisionStatus::Approved)
        ->and($approved->approved_by)->toBe($editor->getKey())
        ->and($approved->assigned_editor_id)->toBeNull()
        ->and($approved->workflows()->count())->toBe(3)
        ->and($approved->workflows()->where('action', 'approve')->count())->toBe(1)
        ->and($approved->pendingRevision->approved_by)->toBe($editor->getKey());

    expect(DB::table('audit_logs')->where('action', 'article.approve')->count())->toBe(1);
});

test('rejection requires remarks and clears the pending revision', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $editor = workflowActor(['articles.claim', 'articles.approve']);
    $this->actingAs($author);
    $article = submitWorkflowArticle(workflowArticle($author), $author);
    $claimed = app(ClaimArticle::class)->handle($article, $editor);

    expect(fn () => app(RejectRevision::class)->handle($claimed, $editor, '   '))
        ->toThrow(ValidationException::class);

    $rejected = app(RejectRevision::class)->handle($claimed, $editor, 'তথ্য যাচাই হয়নি।');

    expect($rejected->status)->toBe(ArticleStatus::Rejected)
        ->and($rejected->pending_revision_id)->toBeNull()
        ->and($rejected->currentVersion->status)->toBe(RevisionStatus::Rejected)
        ->and($rejected->assigned_editor_id)->toBeNull()
        ->and($rejected->workflows()->count())->toBe(3)
        ->and($rejected->workflows()->where('action', 'reject')->value('remarks'))
        ->toBe('তথ্য যাচাই হয়নি।');

    expect(DB::table('audit_logs')->where('action', 'article.reject')->count())->toBe(1);
});

test('edit-any can reopen a rejected article as a cloned working draft', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $editor = workflowActor(['articles.claim', 'articles.approve']);
    $reopener = workflowActor(['articles.edit_any']);
    $this->actingAs($author);
    $article = submitWorkflowArticle(workflowArticle($author), $author);
    $claimed = app(ClaimArticle::class)->handle($article, $editor);
    $rejected = app(RejectRevision::class)->handle($claimed, $editor, 'প্রত্যাখ্যানের কারণ');

    expect(fn () => app(ReopenArticle::class)->handle($rejected, $author))
        ->toThrow(AuthorizationException::class);

    $reopened = app(ReopenArticle::class)->handle($rejected, $reopener);

    expect($reopened->status)->toBe(ArticleStatus::Draft)
        ->and($reopened->pending_revision_id)->toBeNull()
        ->and($reopened->currentVersion->status)->toBe(RevisionStatus::Draft)
        ->and($reopened->currentVersion->version_number)->toBe(2)
        ->and($reopened->currentVersion->based_on_revision_id)->toBe($rejected->current_version_id)
        ->and($reopened->workflows()->count())->toBe(4);
});

test('published article review keeps its public status through request revision and approval', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $editor = workflowActor(['articles.claim', 'articles.approve', 'articles.review']);
    $this->actingAs($author);
    $article = workflowArticle($author);
    $publishedRevision = $article->currentVersion;
    $publishedRevision->status = RevisionStatus::Published;
    $publishedRevision->save();
    $article->forceFill([
        'status' => ArticleStatus::Published,
        'published_version_id' => $publishedRevision->getKey(),
    ])->save();

    $draft = app(CloneRevisionAsDraft::class)
        ->handle($publishedRevision, $author);
    $article->forceFill(['current_version_id' => $draft->getKey()])->save();
    $pending = app(SubmitRevision::class)->handle($article->refresh(), $author);

    expect($pending->status)->toBe(ArticleStatus::Published);

    $claimed = app(ClaimArticle::class)->handle($pending, $editor);
    $returned = app(RequestRevision::class)->handle($claimed, $editor, 'আরও তথ্য যোগ করুন।');

    expect($returned->status)->toBe(ArticleStatus::Published)
        ->and($returned->pending_revision_id)->toBeNull()
        ->and($returned->currentVersion->status)->toBe(RevisionStatus::Draft);

    $resubmitted = app(SubmitRevision::class)->handle($returned, $author);
    $claimedAgain = app(ClaimArticle::class)->handle($resubmitted, $editor);
    $approved = app(ApproveRevision::class)->handle($claimedAgain, $editor);

    expect($approved->status)->toBe(ArticleStatus::Published)
        ->and($approved->pending_revision_id)->not->toBeNull()
        ->and($approved->pendingRevision->status)->toBe(RevisionStatus::Approved);
});

test('workflow endpoints enforce requests and the review queue is permission filtered', function (): void {
    $author = workflowActor(['articles.submit', 'articles.edit_own']);
    $reviewer = workflowActor(['articles.claim', 'articles.review']);
    $this->actingAs($author);
    $article = workflowArticle($author);

    $this->post(route('admin.articles.submit', $article))
        ->assertRedirect();
    $submitted = $article->refresh();

    $this->actingAs($reviewer)
        ->get(route('admin.review.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/review/index')
            ->where('articles.data.0.id', (int) $article->getKey())
            ->where('tab', 'waiting'),
        );

    $claimed = app(ClaimArticle::class)->handle($submitted, $reviewer);

    $this->post(route('admin.articles.request-revision', $claimed), [])
        ->assertSessionHasErrors('remarks');

    expect($article->refresh()->workflows()->count())->toBe(2)
        ->and($article->workflows()->where('action', 'request_revision')->count())->toBe(0);
});
