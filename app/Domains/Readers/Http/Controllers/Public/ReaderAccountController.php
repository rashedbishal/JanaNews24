<?php

namespace App\Domains\Readers\Http\Controllers\Public;

use App\Domains\Readers\Http\Requests\ReaderPasswordUpdateRequest;
use App\Domains\Readers\Http\Requests\ReaderProfileUpdateRequest;
use App\Domains\Readers\Models\Reader;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReaderAccountController
{
    public function show(Request $request): Response
    {
        $reader = $request->user('reader');
        abort_unless($reader instanceof Reader, 403);
        $reader->load('avatar');

        return Inertia::render('reader/profile', [
            'reader' => [
                'id' => (int) $reader->getKey(),
                'name' => $reader->name,
                'email' => $reader->email,
                'phone' => $reader->phone,
                'avatar_media_id' => $reader->avatar_media_id,
                'avatar_url' => $reader->avatar?->url,
                'email_verified' => $reader->hasVerifiedEmail(),
            ],
            'status' => session()->get('status'),
        ]);
    }

    public function update(ReaderProfileUpdateRequest $request): RedirectResponse
    {
        $reader = $request->user('reader');
        abort_unless($reader instanceof Reader, 403);

        $reader->fill($request->safe()->only([
            'name',
            'phone',
            'avatar_media_id',
        ]))->save();

        return back()->with('status', 'আপনার প্রোফাইল হালনাগাদ হয়েছে।');
    }

    public function updatePassword(ReaderPasswordUpdateRequest $request): RedirectResponse
    {
        $reader = $request->user('reader');
        abort_unless($reader instanceof Reader, 403);

        $reader->forceFill([
            'password_hash' => $request->validated('password'),
        ])->save();
        $request->session()->regenerate();

        return back()->with('status', 'আপনার পাসওয়ার্ড হালনাগাদ হয়েছে।');
    }
}
