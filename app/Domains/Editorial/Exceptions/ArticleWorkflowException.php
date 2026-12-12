<?php

namespace App\Domains\Editorial\Exceptions;

use DomainException;

class ArticleWorkflowException extends DomainException
{
    public static function invalidTransition(string $action, string $status): self
    {
        return new self("নিবন্ধের [{$status}] অবস্থা থেকে [{$action}] করা যাবে না।");
    }

    public static function invalidRevision(string $message = 'কাজের জন্য প্রয়োজনীয় সংস্করণটি পাওয়া যায়নি।'): self
    {
        return new self($message);
    }
}
