<?php

namespace App\Domains\Settings\Support;

use App\Domains\Settings\Models\SiteSetting;

final class SecuritySettings
{
    public static function staffLoginMode(): string
    {
        $mode = self::value('security.staff_login_2fa', 'optional');

        return is_string($mode) && in_array($mode, ['off', 'optional', 'required'], true)
            ? $mode
            : 'optional';
    }

    public static function readerRegistrationEnabled(): bool
    {
        return filter_var(self::value('security.reader_registration_2fa', false), FILTER_VALIDATE_BOOLEAN);
    }

    public static function readerLoginEnabled(): bool
    {
        return filter_var(self::value('security.reader_login_2fa', false), FILTER_VALIDATE_BOOLEAN);
    }

    public static function otpExpiryMinutes(): int
    {
        return self::integer('security.otp_expiry_minutes', 10, 3, 30);
    }

    public static function otpMaxAttempts(): int
    {
        return self::integer('security.otp_max_attempts', 5, 3, 10);
    }

    public static function otpResendSeconds(): int
    {
        return self::integer('security.otp_resend_seconds', 60, 30, 300);
    }

    private static function integer(string $key, int $default, int $minimum, int $maximum): int
    {
        $value = self::value($key, $default);

        if (! is_numeric($value)) {
            return $default;
        }

        return max($minimum, min($maximum, (int) $value));
    }

    private static function value(string $key, mixed $default): mixed
    {
        $setting = SiteSetting::query()->where('setting_key', $key)->first(['setting_value']);

        return $setting instanceof SiteSetting ? $setting->setting_value : $default;
    }
}
