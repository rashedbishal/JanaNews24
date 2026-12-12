<?php

namespace App\Support;

use Illuminate\Http\Response;

class XmlResponse
{
    public static function escape(string $value): string
    {
        return htmlspecialchars($value, ENT_XML1 | ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    public static function make(string $xml, string $contentType = 'application/xml'): Response
    {
        return response(
            '<?xml version="1.0" encoding="UTF-8"?>'.$xml,
            200,
            ['Content-Type' => "{$contentType}; charset=UTF-8"],
        );
    }
}
