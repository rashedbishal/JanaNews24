<?php

namespace App\Domains\Readers\Services;

use App\Domains\Readers\Models\Reader;
use App\Domains\Readers\Models\ReaderVerificationCode;
use App\Domains\Readers\Notifications\ReaderLoginCode;
use App\Domains\Readers\Notifications\ReaderRegistrationCode;
use App\Domains\Settings\Support\SecuritySettings;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use InvalidArgumentException;
use RuntimeException;

class ReaderCodeService
{
    private const GENERIC_ERROR = 'কোডটি সঠিক নয়, মেয়াদোত্তীর্ণ বা অনেকবার চেষ্টা করা হয়েছে। নতুন কোড চান।';

    public function issue(Reader $reader, string $purpose, ?string $ip = null): ReaderVerificationCode
    {
        if (! in_array($purpose, ['registration', 'login'], true)) {
            throw new InvalidArgumentException('Invalid reader verification code purpose.');
        }

        $latest = ReaderVerificationCode::query()
            ->where('reader_id', $reader->getKey())
            ->where('purpose', $purpose)
            ->whereNull('consumed_at')
            ->latest('last_sent_at')
            ->first();

        if ($latest instanceof ReaderVerificationCode
            && (int) $latest->last_sent_at->diffInSeconds(now(), false) < SecuritySettings::otpResendSeconds()) {
            throw new RuntimeException('কোডটি ইতিমধ্যে পাঠানো হয়েছে। আবার পাঠাতে অপেক্ষা করুন।');
        }

        $code = (string) random_int(100000, 999999);
        $record = DB::transaction(function () use ($reader, $purpose, $code, $ip): ReaderVerificationCode {
            ReaderVerificationCode::query()
                ->where('reader_id', $reader->getKey())
                ->where('purpose', $purpose)
                ->whereNull('consumed_at')
                ->update(['consumed_at' => now()]);

            return ReaderVerificationCode::query()->create([
                'reader_id' => $reader->getKey(),
                'purpose' => $purpose,
                'code_hash' => Hash::make($code),
                'expires_at' => now()->addMinutes(SecuritySettings::otpExpiryMinutes()),
                'attempts' => 0,
                'consumed_at' => null,
                'last_sent_at' => now(),
                'ip_hash' => $ip === null ? null : hash('sha256', $ip),
            ]);
        });

        $notification = $purpose === 'registration'
            ? new ReaderRegistrationCode($code)
            : new ReaderLoginCode($code);
        $reader->notify($notification);

        return $record;
    }

    public function verify(Reader $reader, string $purpose, string $input): bool
    {
        $input = str_replace(
            ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'],
            ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
            trim($input),
        );

        $record = ReaderVerificationCode::query()
            ->where('reader_id', $reader->getKey())
            ->where('purpose', $purpose)
            ->whereNull('consumed_at')
            ->latest('last_sent_at')
            ->first();

        if (! $record instanceof ReaderVerificationCode
            || $record->expires_at->isPast()
            || $record->attempts >= SecuritySettings::otpMaxAttempts()
            || ! preg_match('/^\d{6}$/', $input)) {
            if ($record instanceof ReaderVerificationCode
                && ($record->expires_at->isPast()
                    || $record->attempts >= SecuritySettings::otpMaxAttempts())) {
                $record->forceFill(['consumed_at' => now()])->save();
            }

            throw new RuntimeException(self::GENERIC_ERROR);
        }

        $record->increment('attempts');

        if (! Hash::check($input, $record->code_hash)) {
            if ($record->attempts >= SecuritySettings::otpMaxAttempts()) {
                $record->forceFill(['consumed_at' => now()])->save();
            }

            throw new RuntimeException(self::GENERIC_ERROR);
        }

        $record->forceFill(['consumed_at' => now()])->save();

        return true;
    }

    public function resendSeconds(Reader $reader, string $purpose): int
    {
        $record = ReaderVerificationCode::query()
            ->where('reader_id', $reader->getKey())
            ->where('purpose', $purpose)
            ->whereNull('consumed_at')
            ->latest('last_sent_at')
            ->first();

        if (! $record instanceof ReaderVerificationCode) {
            return 0;
        }

        return max(
            0,
            SecuritySettings::otpResendSeconds()
                - (int) $record->last_sent_at->diffInSeconds(now(), false),
        );
    }
}
