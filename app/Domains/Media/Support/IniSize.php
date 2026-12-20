<?php

namespace App\Domains\Media\Support;

use InvalidArgumentException;

final class IniSize
{
    public static function toBytes(string|false|null $value): ?int
    {
        if (! is_string($value) || preg_match('/^\s*(-?\d+)\s*([KMG]?)\s*$/i', $value, $matches) !== 1) {
            throw new InvalidArgumentException('The PHP ini size value is not valid.');
        }

        $amount = (int) $matches[1];

        if ($amount === -1 || $amount === 0) {
            return null;
        }

        if ($amount < 0) {
            throw new InvalidArgumentException('The PHP ini size value cannot be negative.');
        }

        $power = match (strtoupper($matches[2])) {
            'K' => 1,
            'M' => 2,
            'G' => 3,
            default => 0,
        };
        $multiplier = 1024 ** $power;

        if ($amount > intdiv(PHP_INT_MAX, $multiplier)) {
            throw new InvalidArgumentException('The PHP ini size value exceeds the integer range.');
        }

        return $amount * $multiplier;
    }
}
