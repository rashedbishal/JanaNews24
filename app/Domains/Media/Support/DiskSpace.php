<?php

namespace App\Domains\Media\Support;

use Throwable;

/**
 * Reads free disk space without ever raising an error. Some shared hosts disable
 * disk_free_space(); then the answer is simply "unknown" (null).
 */
class DiskSpace
{
    public function freeBytes(string $path): ?int
    {
        if (! function_exists('disk_free_space')) {
            return null;
        }

        try {
            $freeBytes = @disk_free_space($path);
        } catch (Throwable) {
            return null;
        }

        return $freeBytes === false ? null : (int) $freeBytes;
    }
}
