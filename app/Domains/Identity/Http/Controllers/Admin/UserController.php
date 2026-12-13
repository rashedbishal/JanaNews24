<?php

namespace App\Domains\Identity\Http\Controllers\Admin;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Contributors\Enums\ContributorType;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Identity\Actions\AssignRoles;
use App\Domains\Identity\Http\Requests\Admin\StoreUserRequest;
use App\Domains\Identity\Http\Requests\Admin\UpdateUserRequest;
use App\Domains\Identity\Http\Requests\Admin\UserIndexRequest;
use App\Domains\Identity\Models\Role;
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
        $usersQuery = User::query()->with('roles:id,name,display_name');

        if (filled($filters['search'] ?? null)) {
            $search = (string) $filters['search'];
            $usersQuery->where(static function (Builder $query) use ($search): void {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if (filled($filters['role'] ?? null)) {
            $usersQuery->whereHas(
                'roles',
                static fn (Builder $query) => $query->whereKey((int) $filters['role']),
            );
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
                'roles' => $user->roles->pluck('name')->all(),
            ]);

        return Inertia::render('admin/users/index', [
            'users' => $users,
            'roles' => Role::query()->orderBy('display_name')->get(['id', 'name', 'display_name']),
            'filters' => [
                'search' => $filters['search'] ?? '',
                'role' => $filters['role'] ?? '',
                'status' => $filters['status'] ?? '',
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/users/create', [
            'roles' => $this->roleOptions(),
            'contributorTypes' => $this->contributorTypes(),
        ]);
    }

    public function store(StoreUserRequest $request, AssignRoles $assignRoles): RedirectResponse
    {
        $validated = $request->validated();
        $actor = $request->user();
        $createContributor = $request->boolean('create_contributor');
        abort_unless($actor instanceof User, 403);

        $user = DB::transaction(function () use ($validated, $actor, $assignRoles, $createContributor): User {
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

            $assignRoles->handle($actor, $user, array_values($validated['roles'] ?? []));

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
        $user->load('roles:id,name,display_name');

        return Inertia::render('admin/users/edit', [
            'user' => [
                'id' => $user->getKey(),
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'designation' => $user->designation,
                'bio' => $user->bio,
                'is_active' => $user->is_active,
                'role_ids' => $user->roles->modelKeys(),
            ],
            'roles' => $this->roleOptions(),
        ]);
    }

    public function update(
        UpdateUserRequest $request,
        User $user,
        AssignRoles $assignRoles,
    ): RedirectResponse {
        $validated = $request->validated();
        $actor = $request->user();
        abort_unless($actor instanceof User, 403);

        DB::transaction(function () use ($validated, $user, $actor, $assignRoles): void {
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

            $assignRoles->handle($actor, $user, array_values($validated['roles'] ?? []));
        });

        return to_route('admin.users.edit', $user)
            ->with('success', 'কর্মী অ্যাকাউন্ট হালনাগাদ হয়েছে।');
    }

    /**
     * @return list<array{id: int, name: string, display_name: string}>
     */
    private function roleOptions(): array
    {
        return array_values(Role::query()
            ->orderBy('display_name')
            ->get(['id', 'name', 'display_name'])
            ->map(static fn (Role $role): array => [
                'id' => (int) $role->getKey(),
                'name' => $role->name,
                'display_name' => $role->display_name,
            ])
            ->all());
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
