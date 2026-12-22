<?php

namespace App\Domains\Editorial\Exceptions;

use DomainException;

class ArticleStateException extends DomainException
{
    public static function invalidTransition(string $action, string $status): self
    {
        return new self(__('admin.errors.article_state_transition', [
            'action' => __('admin.actions.'.$action),
            'status' => __('admin.enums.article_status.'.$status),
        ]));
    }

    public static function archiveBeforeDelete(): self
    {
        return new self(__('admin.errors.article_archive_first'));
    }
}
