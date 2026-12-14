<?php

namespace App\Domains\Editorial\Exceptions;

use DomainException;

class ArticleStateException extends DomainException
{
    public static function invalidTransition(string $action, string $status): self
    {
        return new self("নিবন্ধের [{$status}] অবস্থা থেকে [{$action}] করা যাবে না।");
    }
}
