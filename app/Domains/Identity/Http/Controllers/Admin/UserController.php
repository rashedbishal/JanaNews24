<?php

namespace App\Domains\Identity\Http\Controllers\Admin;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Contributors\Enums\ContributorType;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Identity\Http\Requests\Admin\StoreUserRequest;
use App\Domains\Identity\Http\Requests\Admin\UpdateUserRequest;
use App\Domains\Identity\Http\Requests\Admin\UserIndexRequest;
use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class UserController
{
    public function index(UserIndexRequest $request): Response
    {
        $filters = $request->validated();
        $usersQuery = User::query();

        if (filled($filters['search'] ?? null)) {
            $search = (string) $filters['search'];
            $usersQuery->where(static function (Builder $query) use ($search): void {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if (filled($filters['status'] ?? null)) {
            $usersQuery->where('is_active', $filters['status'] === 'active');
        }

        $users = $usersQuery
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (User $user): array => [
                'id' => $user->getKey(),
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'designation' => $user->designation,
                'is_active' => $user->is_active,
                'is_self' => $request->user()?->is($user) ?? false,
            ]);

        return Inertia::render('admin/users/index', [
            'users' => $users,
            'filters' => [
                'search' => $filters['search'] ?? '',
                'status' => $filters['status'] ?? '',
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/users/create', [
            'contributorTypes' => $this->contributorTypes(),
        ]);
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $createContributor = $request->boolean('create_contributor');

        $user = DB::transaction(function () use ($validated, $createContributor): User {
            $user = User::query()->create([
                ...Arr::only($validated, [
                    'name',
                    'email',
                    'phone',
                    'designation',
                    'bio',
                    'password',
                ]),
                'is_active' => true,
            ]);

            if ($createContributor) {
                $slug = Str::slug($user->name) ?: 'staff';

                Contributor::query()->create([
                    'user_id' => $user->getKey(),
                    'name' => $user->name,
                    'slug' => "{$slug}-{$user->getKey()}",
                    'designation' => $user->designation,
                    'bio' => $user->bio,
                    'contributor_type' => $validated['contributor_type'],
                    'is_active' => true,
                ]);
            }

            app(AuditLogger::class)->log(
                'user.created',
                $user,
                null,
                Arr::only($user->getAttributes(), [
                    'name',
                    'email',
                    'phone',
                    'designation',
                    'is_active',
                ]),
            );

            return $user;
        });

        return to_route('admin.users.edit', $user)
            ->with('success', 'কর্মী অ্যাকাউন্ট তৈরি হয়েছে।');
    }

    public function edit(User $user): Response
    {
        return Inertia::render('admin/users/edit', [
            'user' => [
                'id' => $user->getKey(),
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'designation' => $user->designation,
                'bio' => $user->bio,
                'is_active' => $user->is_active,
            ],
        ]);
    }

    public function update(
        UpdateUserRequest $request,
        User $user,
    ): RedirectResponse {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $user): void {
            $user = User::query()->whereKey($user->getKey())->lockForUpdate()->firstOrFail();
            $attributes = Arr::only($validated, [
                'name',
                'email',
                'phone',
                'designation',
                'bio',
                'password',
            ]);

            if (blank($attributes['password'] ?? null)) {
                unset($attributes['password']);
            }

            $trackedFields = ['name', 'email', 'phone', 'designation', 'bio', 'email_verified_at'];
            $oldValues = $user->only($trackedFields);

            $user->fill($attributes);

            if ($user->isDirty('email')) {
                $user->email_verified_at = null;
            }

            $dirtyFields = array_intersect($trackedFields, array_keys($user->getDirty()));
            $newValues = $user->only($dirtyFields);
            $user->save();

            if ($dirtyFields !== []) {
                app(AuditLogger::class)->log(
                    'user.updated',
                    $user,
                    Arr::only($oldValues, $dirtyFields),
                    $newValues,
                );
            }

        });

        return to_route('admin.users.edit', $user)
            ->with('success', 'কর্মী অ্যাকাউন্ট হালনাগাদ হয়েছে।');
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    private function contributorTypes(): array
    {
        return array_map(
            static fn (ContributorType $type): array => [
                'value' => $type->value,
                'label' => $type->label(),
            ],
            [ContributorType::StaffReporter, ContributorType::Photographer],
        );
    }
}
