<?php

namespace App\Console\Commands;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Symfony\Component\Console\Terminal;

class BootstrapSuperAdmin extends Command
{
    protected $signature = 'admin:bootstrap-super-admin
        {--name= : Full name}
        {--email= : Email address}
        {--phone= : Phone number}
        {--generate-password : Create a random password and show it once}';

    protected $description = 'Create the first active super admin account during initial setup';

    public function handle(AuditLogger $auditLogger): int
    {
        if ($this->activeSuperAdminExists()) {
            return $this->refuse();
        }

        $name = trim((string) ($this->option('name') ?? $this->ask('Name')));
        $email = trim((string) ($this->option('email') ?? $this->ask('Email (optional)')));
        $phone = trim((string) ($this->option('phone') ?? $this->ask('Phone (optional)')));

        $generated = $this->option('generate-password') === true || ! $this->canHideTypedPassword();

        if ($generated) {
            if (! $this->option('generate-password')) {
                $this->warn('This server does not allow hiding typed text, so a random password is created instead.');
            }

            $password = $this->generatePassword();
            $passwordConfirmation = $password;
        } else {
            $password = (string) $this->secret('Password (minimum 12 characters)');
            $passwordConfirmation = (string) $this->secret('Confirm password');
        }

        $input = [
            'name' => $name,
            'email' => $email !== '' ? $email : null,
            'phone' => $phone !== '' ? $phone : null,
            'password' => $password,
            'password_confirmation' => $passwordConfirmation,
        ];
        $validator = Validator::make($input, [
            'name' => ['required', 'string', 'max:150'],
            'email' => ['nullable', 'required_without:phone', 'email', 'max:191', 'unique:users,email'],
            'phone' => ['nullable', 'required_without:email', 'string', 'max:20', 'unique:users,phone'],
            'password' => ['required', 'string', 'confirmed', $this->passwordRule()],
        ]);

        if ($validator->fails()) {
            $this->error($validator->errors()->first());

            return self::FAILURE;
        }

        $user = DB::transaction(function () use ($auditLogger, $input): ?User {
            if ($this->activeSuperAdminExists(lock: true)) {
                return null;
            }

            $user = User::query()->create([
                'name' => $input['name'],
                'email' => $input['email'],
                'phone' => $input['phone'],
                'password' => $input['password'],
                'is_active' => true,
            ]);

            if ($user->email !== null) {
                $user->markEmailAsVerified();
            }

            $user->role = StaffRole::SuperAdmin;
            $user->save();

            $auditLogger->log('admin.created', $user, null, [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role->value,
                'permissions' => [],
                'is_active' => $user->is_active,
            ]);

            return $user;
        });

        if ($user === null) {
            return $this->refuse();
        }

        $this->info("Created initial super admin account {$user->getKey()}.");
        $this->line('Sign in at '.rtrim((string) config('app.url'), '/').'/admin/login');
        $this->line('Login: '.($user->email ?? $user->phone));

        if ($generated) {
            $this->newLine();
            $this->line("Password: {$password}");
            $this->warn('Write this password down now. It is shown only once and is not stored anywhere in readable form.');
            $this->warn('Sign in, then change it under Settings > Password.');
        }

        return self::SUCCESS;
    }

    private function activeSuperAdminExists(bool $lock = false): bool
    {
        $query = DB::table('users')
            ->where('role', StaffRole::SuperAdmin->value)
            ->where('is_active', true)
            ->whereNull('deleted_at');

        return ($lock ? $query->lockForUpdate() : $query)->exists();
    }

    private function refuse(): int
    {
        $this->error('An active super admin already exists; bootstrap is only available before the first one.');

        return self::FAILURE;
    }

    /**
     * Hidden typing needs the stty tool, which some shared hosts block. An
     * interactive terminal without it would show the password as it is typed.
     */
    private function canHideTypedPassword(): bool
    {
        return ! $this->input->isInteractive()
            || ! stream_isatty(STDIN)
            || Terminal::hasSttyAvailable();
    }

    private function passwordRule(): Password
    {
        return Password::min(12)->mixedCase()->letters()->numbers()->symbols();
    }

    private function generatePassword(): string
    {
        do {
            $password = Str::password(20);
        } while (Validator::make(
            ['password' => $password],
            ['password' => [$this->passwordRule()]],
        )->fails());

        return $password;
    }
}
