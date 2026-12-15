<?php

namespace App\Domains\Readers\Http\Controllers\Public;

use App\Domains\Readers\Http\Requests\ReaderLoginRequest;
use App\Domains\Readers\Http\Requests\ReaderRegisterRequest;
use App\Domains\Readers\Models\Reader;
use App\Domains\Readers\Services\ReaderCodeService;
use App\Domains\Settings\Support\SecuritySettings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ReaderAuthController
{
    public function registerForm(): Response
    {
        return Inertia::render('reader/register', [
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]);
    }

    public function store(ReaderRegisterRequest $request, ReaderCodeService $codes): RedirectResponse
    {
        $reader = Reader::query()->create([
            'name' => $request->validated('name'),
            'email' => $request->validated('email'),
            'password_hash' => $request->validated('password'),
        ]);

        if (SecuritySettings::readerRegistrationEnabled()) {
            try {
                $codes->issue($reader, 'registration', $request->ip());
            } catch (\Throwable $exception) {
                Log::warning('Reader registration code email failed', [
                    'reader_id' => $reader->getKey(),
                    'exception' => $exception::class,
                ]);

                return redirect()->route('reader.register')
                    ->withErrors(['email' => 'যাচাই কোড ইমেইলে পাঠানো যায়নি। পরে আবার চেষ্টা করুন।']);
            }

            $request->session()->put([
                'reader.code.reader_id' => $reader->getKey(),
                'reader.code.purpose' => 'registration',
                'reader.code.expires_at' => time() + (SecuritySettings::otpExpiryMinutes() * 60),
                'reader.code.remember' => false,
            ]);

            return redirect()->route('reader.verification.code');
        }

        $reader->sendEmailVerificationNotification();
        Auth::guard('reader')->login($reader);
        $request->session()->regenerate();

        return redirect()->route('reader.verification.notice')
            ->with('status', 'আপনার ইমেইলে যাচাইকরণ লিংক পাঠানো হয়েছে।');
    }

    public function loginForm(): Response
    {
        return Inertia::render('reader/login', [
            'status' => session()->get('status'),
        ]);
    }

    public function authenticate(ReaderLoginRequest $request, ReaderCodeService $codes): RedirectResponse
    {
        $credentials = [
            'email' => $request->validated('email'),
            'password' => $request->validated('password'),
            'is_active' => true,
        ];

        $reader = Reader::query()->where('email', $credentials['email'])->first();
        if (! $reader instanceof Reader
            || ! $reader->is_active
            || ! Hash::check($request->validated('password'), $reader->password_hash)) {
            throw ValidationException::withMessages([
                'email' => 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।',
            ]);
        }

        if (! $reader->hasVerifiedEmail()) {
            Auth::guard('reader')->login($reader, false);
            $reader->sendEmailVerificationNotification();
            $request->session()->regenerate();

            return redirect()->route('reader.verification.notice')
                ->with('status', 'আপনার ইমেইলে যাচাইকরণ লিংক পাঠানো হয়েছে।');
        }

        if (SecuritySettings::readerLoginEnabled()) {
            try {
                $codes->issue($reader, 'login', $request->ip());
            } catch (\Throwable $exception) {
                Log::warning('Reader login code email failed', [
                    'reader_id' => $reader->getKey(),
                    'exception' => $exception::class,
                ]);

                return redirect()->route('reader.login')
                    ->withErrors(['email' => 'যাচাই কোড ইমেইলে পাঠানো যায়নি। আবার চেষ্টা করুন।']);
            }

            $request->session()->put([
                'reader.code.reader_id' => $reader->getKey(),
                'reader.code.purpose' => 'login',
                'reader.code.expires_at' => time() + (SecuritySettings::otpExpiryMinutes() * 60),
                'reader.code.remember' => $request->boolean('remember'),
            ]);

            return redirect()->route('reader.verification.code');
        }

        Auth::guard('reader')->login($reader, $request->boolean('remember'));

        $request->session()->regenerate();

        return redirect()->intended(route('reader.account'));
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::guard('reader')->logout();
        $request->session()->regenerate();
        $request->session()->regenerateToken();

        return redirect()->route('public.home')
            ->with('success', 'আপনি পাঠক অ্যাকাউন্ট থেকে লগআউট করেছেন।');
    }
}
