<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Actions\ResetStaffTwoFactor;
use App\Domains\Identity\Models\User;
use App\Domains\Readers\Models\Reader;
use App\Domains\Readers\Models\ReaderVerificationCode;
use App\Domains\Readers\Notifications\ReaderLoginCode;
use App\Domains\Readers\Notifications\ReaderRegistrationCode;
use App\Domains\Readers\Services\ReaderCodeService;
use App\Domains\Settings\Http\Requests\Admin\UpdateSiteSettingsRequest;
use App\Domains\Settings\Models\SiteSetting;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Validator;

test('security settings save and validate OTP ranges', function () {
    config([
        'mail.default' => 'smtp',
        'mail.mailers.smtp.host' => 'smtp.example.test',
        'mail.from.address' => 'noreply@jananews.test',
    ]);

    $admin = User::factory()->create();

    $this->actingAs($admin)->put(route('admin.settings.update'), [
        'group' => 'security',
        'settings' => [
            'security' => [
                'staff_login_2fa' => 'required',
                'reader_registration_2fa' => true,
                'reader_login_2fa' => true,
                'otp_expiry_minutes' => 10,
                'otp_max_attempts' => 5,
                'otp_resend_seconds' => 60,
            ],
        ],
    ])->assertSessionHasNoErrors();

    expect(SiteSetting::query()->where('setting_key', 'security.staff_login_2fa')->firstOrFail()->setting_value)
        ->toBe('required')
        ->and(SiteSetting::query()->where('setting_key', 'security.otp_expiry_minutes')->firstOrFail()->setting_value)
        ->toBe(10);

    $invalidRequest = new UpdateSiteSettingsRequest;
    $invalidRequest->merge([
        'group' => 'security',
        'settings' => [
            'security' => [
                'staff_login_2fa' => 'required',
                'reader_registration_2fa' => false,
                'reader_login_2fa' => false,
                'otp_expiry_minutes' => 2,
                'otp_max_attempts' => 20,
                'otp_resend_seconds' => 20,
            ],
        ],
    ]);
    $validator = Validator::make($invalidRequest->all(), $invalidRequest->rules());

    expect($validator->fails())->toBeTrue()
        ->and($validator->errors()->has('settings.security.otp_expiry_minutes'))->toBeTrue()
        ->and($validator->errors()->has('settings.security.otp_max_attempts'))->toBeTrue()
        ->and($validator->errors()->has('settings.security.otp_resend_seconds'))->toBeTrue();
});

test('security settings refuse reader codes with log mail', function () {
    config(['mail.default' => 'log']);
    $admin = User::factory()->create();

    $this->actingAs($admin)->put(route('admin.settings.update'), [
        'group' => 'security',
        'settings' => [
            'security' => [
                'staff_login_2fa' => 'optional',
                'reader_registration_2fa' => true,
                'reader_login_2fa' => false,
                'otp_expiry_minutes' => 10,
                'otp_max_attempts' => 5,
                'otp_resend_seconds' => 60,
            ],
        ],
    ])->assertSessionHasErrors('settings.security.reader_registration_2fa');
});

test('required staff mode redirects users without confirmed TOTP', function () {
    $admin = User::factory()->create();
    $requiredMode = new SiteSetting(['setting_key' => 'security.staff_login_2fa']);
    $requiredMode->setJsonValue('required');
    $requiredMode->save();

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertRedirect(route('admin.settings.security.edit'));
});

test('staff reset 2fa command clears secrets and writes an audit row', function () {
    $admin = User::factory()->create([
        'phone' => '+8801700000099',
        'two_factor_secret' => 'encrypted-secret',
        'two_factor_recovery_codes' => '["one"]',
        'two_factor_confirmed_at' => now(),
    ]);

    $this->actingAs($admin);
    app(ResetStaffTwoFactor::class)->handle($admin);

    expect($admin->fresh()->two_factor_secret)->toBeNull()
        ->and($admin->fresh()->two_factor_recovery_codes)->toBeNull()
        ->and(AuditLog::query()->where('action', 'staff.2fa.reset')->exists())->toBeTrue();

    $this->artisan('jananews:reset-2fa', ['identifier' => $admin->phone])
        ->assertSuccessful();
});

test('reader registration code flow creates hashed pending code', function () {
    Notification::fake();
    SiteSetting::query()->updateOrCreate(
        ['setting_key' => 'security.reader_registration_2fa'],
        ['setting_value' => json_encode(true)],
    );

    $this->post(route('reader.register.store'), [
        'name' => 'Test Reader',
        'email' => 'reader@example.test',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ])->assertRedirect(route('reader.verification.code'));

    $reader = Reader::query()->where('email', 'reader@example.test')->firstOrFail();

    $this->assertGuest('reader');
    expect($reader->email_verified_at)->toBeNull();
    Notification::assertSentTo($reader, ReaderRegistrationCode::class);

    $code = ReaderVerificationCode::query()->where('reader_id', $reader->getKey())->firstOrFail();
    expect($code->code_hash)->not->toBe('');
});

test('reader login code flow does not sign in before verification', function () {
    Notification::fake();
    $reader = Reader::factory()->create();
    SiteSetting::query()->updateOrCreate(
        ['setting_key' => 'security.reader_login_2fa'],
        ['setting_value' => json_encode(true)],
    );

    $this->post(route('reader.login.store'), [
        'email' => $reader->email,
        'password' => 'password',
        'remember' => true,
    ])->assertRedirect(route('reader.verification.code'));

    $this->assertGuest('reader');
    expect(session('reader.code.reader_id'))->toBe($reader->getKey())
        ->and(session('reader.code.purpose'))->toBe('login')
        ->and(session('reader.code.remember'))->toBeTrue();

    Notification::assertSentTo($reader, ReaderLoginCode::class);
});

test('reader code verification is consumed and wrong code is generic', function () {
    Notification::fake();
    $reader = Reader::factory()->create();
    $service = app(ReaderCodeService::class);
    $record = $service->issue($reader, 'login', '127.0.0.1');

    Notification::assertSentTo($reader, ReaderLoginCode::class);
    $this->withSession([
        'reader.code.reader_id' => $reader->getKey(),
        'reader.code.purpose' => 'login',
        'reader.code.expires_at' => time() + 600,
        'reader.code.remember' => false,
    ]);

    $this->post(route('reader.verification.code.verify'), ['code' => '000000'])
        ->assertSessionHasErrors('code');

    expect($record->fresh()->attempts)->toBe(1)
        ->and($record->fresh()->consumed_at)->toBeNull();
});

test('prune reader codes removes only old consumed or expired rows', function () {
    $reader = Reader::factory()->create();
    ReaderVerificationCode::query()->create([
        'reader_id' => $reader->getKey(),
        'purpose' => 'login',
        'code_hash' => 'old',
        'expires_at' => now()->subDays(8),
        'attempts' => 0,
        'consumed_at' => now()->subDays(8),
        'last_sent_at' => now()->subDays(8),
    ]);
    $recent = ReaderVerificationCode::query()->create([
        'reader_id' => $reader->getKey(),
        'purpose' => 'login',
        'code_hash' => 'recent',
        'expires_at' => now()->addMinutes(10),
        'attempts' => 0,
        'consumed_at' => null,
        'last_sent_at' => now(),
    ]);

    $this->artisan('readers:prune-codes')->assertSuccessful();

    expect(ReaderVerificationCode::query()->whereKey($recent->getKey())->exists())->toBeTrue()
        ->and(ReaderVerificationCode::query()->count())->toBe(1);
});
