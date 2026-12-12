<?php

namespace App\Domains\Readers\Http\Controllers\Public;

use App\Domains\Readers\Models\Reader;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReaderVerificationController
{
    public function notice(): Response
    {
        return Inertia::render('reader/verify-email', [
            'status' => session()->get('status'),
        ]);
    }

    public function resend(Request $request): RedirectResponse
    {
        $reader = $request->user('reader');
        abort_unless($reader instanceof Reader, 403);

        if ($reader->hasVerifiedEmail()) {
            return redirect()->route('reader.account');
        }

        $reader->sendEmailVerificationNotification();

        return back()->with('status', 'যাচাইকরণ লিংকটি ইমেইলে পাঠানো হয়েছে।');
    }

    public function verify(Request $request, int $id, string $hash): RedirectResponse
    {
        $reader = Reader::query()->findOrFail($id);

        if (
            ! $reader->is_active
            || ! hash_equals(sha1($reader->getEmailForVerification()), $hash)
        ) {
            abort(403);
        }

        if (! $reader->hasVerifiedEmail()) {
            $reader->markEmailAsVerified();
        }

        $authenticatedReader = $request->user('reader');
        $destination = $authenticatedReader instanceof Reader
            && $authenticatedReader->is($reader)
            ? 'reader.account'
            : 'reader.login';

        return redirect()->route($destination)
            ->with('status', 'আপনার ইমেইল ঠিকানা যাচাই হয়েছে।');
    }
}
