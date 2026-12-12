<?php

namespace App\Domains\Settings\Http\Controllers\Public;

use App\Domains\Settings\Http\Requests\Public\ContactRequest;
use App\Domains\Settings\Models\SiteSetting;
use App\Mail\ContactMessage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Mail;

class ContactController
{
    public function store(ContactRequest $request): RedirectResponse
    {
        $contact = SiteSetting::query()
            ->where('setting_key', 'contact')
            ->first()
            ?->setting_value;
        $recipient = is_array($contact) ? ($contact['email'] ?? null) : null;

        abort_unless(
            is_string($recipient) && filter_var($recipient, FILTER_VALIDATE_EMAIL),
            503,
            'যোগাযোগ ইমেইলটি এখনো কনফিগার করা হয়নি।',
        );

        $message = $request->validated();
        Mail::to($recipient)->send(new ContactMessage(
            (string) $message['name'],
            (string) $message['email'],
            (string) $message['message'],
        ));

        return to_route('public.contact')->with('success', 'আপনার বার্তাটি পাঠানো হয়েছে। ধন্যবাদ।');
    }
}
