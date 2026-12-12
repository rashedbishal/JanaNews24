<?php

namespace App\Domains\Readers\Http\Controllers\Public;

use App\Domains\Readers\Http\Requests\ReaderForgotPasswordRequest;
use App\Domains\Readers\Http\Requests\ReaderResetPasswordRequest;
use App\Domains\Readers\Models\Reader;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ReaderPasswordController
{
    public function forgotForm(): Response
    {
        return Inertia::render('reader/forgot-password', [
            'status' => session()->get('status'),
        ]);
    }

    public function sendResetLink(ReaderForgotPasswordRequest $request): RedirectResponse
    {
        Password::broker('readers')->sendResetLink($request->validated());

        return back()->with(
            'status',
            'অ্যাকাউন্ট থাকলে পাসওয়ার্ড পরিবর্তনের নির্দেশনা ইমেইলে পাঠানো হবে।',
        );
    }

    public function resetForm(string $token): Response
    {
        return Inertia::render('reader/reset-password', [
            'token' => $token,
            'email' => request()->query('email', ''),
            'passwordRules' => \Illuminate\Validation\Rules\Password::defaults()->toPasswordRulesString(),
        ]);
    }

    public function updatePassword(ReaderResetPasswordRequest $request): RedirectResponse
    {
        $status = Password::broker('readers')->reset(
            $request->validated(),
            static function (Reader $reader, string $password): void {
                $reader->forceFill([
                    'password_hash' => $password,
                    'remember_token' => Str::random(60),
                ])->save();
            },
        );

        if ($status === Password::PASSWORD_RESET) {
            return redirect()->route('reader.login')
                ->with('status', 'আপনার পাসওয়ার্ড পরিবর্তন হয়েছে।');
        }

        return back()
            ->withInput($request->only('email'))
            ->withErrors(['email' => 'পাসওয়ার্ড পরিবর্তনের লিংকটি মেয়াদোত্তীর্ণ বা সঠিক নয়।']);
    }
}
