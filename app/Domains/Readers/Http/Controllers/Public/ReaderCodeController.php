<?php

namespace App\Domains\Readers\Http\Controllers\Public;

use App\Domains\Readers\Http\Requests\ReaderCodeVerifyRequest;
use App\Domains\Readers\Models\Reader;
use App\Domains\Readers\Services\ReaderCodeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class ReaderCodeController
{
    public function show(Request $request, ReaderCodeService $codes): Response|RedirectResponse
    {
        $pending = $this->pending($request);
        if ($pending === null) {
            return redirect()->route('reader.login');
        }

        [$reader, $purpose] = $pending;

        return Inertia::render('reader/verify-code', [
            'purpose' => $purpose,
            'resendSeconds' => $codes->resendSeconds($reader, $purpose),
            'status' => $request->session()->get('status'),
        ]);
    }

    public function verify(
        ReaderCodeVerifyRequest $request,
        ReaderCodeService $codes,
    ): RedirectResponse {
        $pending = $this->pending($request);
        if ($pending === null) {
            return redirect()->route('reader.login');
        }

        [$reader, $purpose] = $pending;

        try {
            $codes->verify($reader, $purpose, (string) $request->validated('code'));
        } catch (RuntimeException $exception) {
            throw ValidationException::withMessages([
                'code' => $exception->getMessage(),
            ]);
        }

        if ($purpose === 'registration') {
            $reader->markEmailAsVerified();
            $remember = false;
        } else {
            $remember = (bool) $request->session()->pull('reader.code.remember', false);
        }

        $request->session()->forget([
            'reader.code.reader_id',
            'reader.code.purpose',
            'reader.code.expires_at',
        ]);
        $request->session()->regenerate();
        Auth::guard('reader')->login($reader, $remember);

        return redirect()->intended(route('reader.account'));
    }

    public function resend(Request $request, ReaderCodeService $codes): RedirectResponse
    {
        $pending = $this->pending($request);
        if ($pending === null) {
            return redirect()->route('reader.login');
        }

        [$reader, $purpose] = $pending;

        try {
            $codes->issue($reader, $purpose, $request->ip());
        } catch (\Throwable $exception) {
            Log::warning('Reader verification code resend failed', [
                'reader_id' => $reader->getKey(),
                'purpose' => $purpose,
                'exception' => $exception::class,
            ]);

            return back()->withErrors([
                'code' => 'কোডটি পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।',
            ]);
        }

        return back()->with('status', 'নতুন যাচাই কোড ইমেইলে পাঠানো হয়েছে।');
    }

    public function cancel(Request $request): RedirectResponse
    {
        $request->session()->forget([
            'reader.code.reader_id',
            'reader.code.purpose',
            'reader.code.expires_at',
            'reader.code.remember',
        ]);

        return redirect()->route('reader.login');
    }

    /**
     * @return array{0: Reader, 1: string}|null
     */
    private function pending(Request $request): ?array
    {
        $readerId = $request->session()->get('reader.code.reader_id');
        $purpose = $request->session()->get('reader.code.purpose');
        $expiresAt = $request->session()->get('reader.code.expires_at');

        if (! is_numeric($readerId)
            || ! is_string($purpose)
            || ! is_numeric($expiresAt)
            || (int) $expiresAt < time()) {
            $request->session()->forget([
                'reader.code.reader_id',
                'reader.code.purpose',
                'reader.code.expires_at',
                'reader.code.remember',
            ]);

            return null;
        }

        $reader = Reader::query()->whereKey((int) $readerId)->where('is_active', true)->first();
        if (! $reader instanceof Reader || ! in_array($purpose, ['registration', 'login'], true)) {
            return null;
        }

        return [$reader, $purpose];
    }
}
