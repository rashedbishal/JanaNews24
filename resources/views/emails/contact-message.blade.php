<h1>@lang('mail.contact.heading')</h1>
<p><strong>@lang('mail.contact.name'):</strong> {{ $senderName }}</p>
<p><strong>@lang('mail.contact.email'):</strong> {{ $senderEmail }}</p>
<p><strong>@lang('mail.contact.message'):</strong></p>
<p>{!! nl2br(e($messageBody)) !!}</p>
