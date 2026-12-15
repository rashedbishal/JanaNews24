<?php

namespace App\Domains\Settings\Support;

use InvalidArgumentException;

final class SiteSettingValues
{
    private const EMPTY_PAGE = [
        'title' => '',
        'body' => ['type' => 'doc', 'content' => [['type' => 'paragraph']]],
    ];

    /**
     * @var array<string, array{
     *     type: 'string'|'nullable_integer'|'integer'|'boolean'|'array'|'object'|'page',
     *     default: mixed,
     *     empty: mixed
     * }>
     */
    private const DEFINITIONS = [
        'site.name' => ['type' => 'string', 'default' => '', 'empty' => ''],
        'site.tagline' => ['type' => 'string', 'default' => '', 'empty' => ''],
        'site.logo_media_id' => ['type' => 'nullable_integer', 'default' => null, 'empty' => null],
        'contact' => [
            'type' => 'object',
            'default' => ['address' => '', 'phone' => '', 'email' => ''],
            'empty' => ['address' => '', 'phone' => '', 'email' => ''],
        ],
        'social' => [
            'type' => 'object',
            'default' => ['facebook' => '', 'youtube' => '', 'x' => ''],
            'empty' => ['facebook' => '', 'youtube' => '', 'x' => ''],
        ],
        'seo.default_meta_description' => ['type' => 'string', 'default' => '', 'empty' => ''],
        'robots.rules' => [
            'type' => 'array',
            'default' => ['User-agent: *', 'Allow: /'],
            'empty' => [],
        ],
        'uploads.max_image_mb' => ['type' => 'integer', 'default' => 10, 'empty' => 10],
        'uploads.max_video_mb' => ['type' => 'integer', 'default' => 200, 'empty' => 200],
        'comments.enabled' => ['type' => 'boolean', 'default' => true, 'empty' => false],
        'display.numerals' => ['type' => 'string', 'default' => 'bn', 'empty' => 'bn'],
        'display.secondary_calendar' => ['type' => 'boolean', 'default' => false, 'empty' => false],
        'security.staff_login_2fa' => ['type' => 'string', 'default' => 'optional', 'empty' => 'optional'],
        'security.reader_registration_2fa' => ['type' => 'boolean', 'default' => false, 'empty' => false],
        'security.reader_login_2fa' => ['type' => 'boolean', 'default' => false, 'empty' => false],
        'security.otp_expiry_minutes' => ['type' => 'integer', 'default' => 10, 'empty' => 10],
        'security.otp_max_attempts' => ['type' => 'integer', 'default' => 5, 'empty' => 5],
        'security.otp_resend_seconds' => ['type' => 'integer', 'default' => 60, 'empty' => 60],
        'pages.about' => ['type' => 'page', 'default' => self::EMPTY_PAGE, 'empty' => self::EMPTY_PAGE],
        'pages.contact' => ['type' => 'page', 'default' => self::EMPTY_PAGE, 'empty' => self::EMPTY_PAGE],
        'pages.editorial_policy' => ['type' => 'page', 'default' => self::EMPTY_PAGE, 'empty' => self::EMPTY_PAGE],
        'pages.privacy_policy' => ['type' => 'page', 'default' => self::EMPTY_PAGE, 'empty' => self::EMPTY_PAGE],
    ];

    public static function normalize(string $key, mixed $value): mixed
    {
        $definition = self::DEFINITIONS[$key] ?? throw new InvalidArgumentException(
            "Unknown site setting [{$key}].",
        );

        if ($value === null || $value === '') {
            return $definition['empty'];
        }

        return match ($definition['type']) {
            'string' => is_string($value) ? $value : $definition['empty'],
            'nullable_integer' => is_numeric($value) ? (int) $value : null,
            'integer' => is_numeric($value) ? (int) $value : $definition['default'],
            'boolean' => filter_var($value, FILTER_VALIDATE_BOOLEAN),
            'array' => is_array($value) ? array_values($value) : $definition['empty'],
            'object' => self::normalizeStringObject($value, $definition['empty']),
            'page' => self::normalizePage($value, $definition['empty']),
        };
    }

    /**
     * @param  array<string, string>  $emptyValue
     * @return array<string, string>
     */
    private static function normalizeStringObject(mixed $value, array $emptyValue): array
    {
        $values = is_array($value) ? $value : [];
        $normalized = [];

        foreach ($emptyValue as $key => $empty) {
            $normalized[$key] = is_string($values[$key] ?? null) ? $values[$key] : $empty;
        }

        return $normalized;
    }

    /**
     * @param  array{title: string, body: array<string, mixed>}  $emptyValue
     * @return array{title: string, body: array<string, mixed>}
     */
    private static function normalizePage(mixed $value, array $emptyValue): array
    {
        $page = is_array($value) ? $value : [];
        $body = $page['body'] ?? null;

        return [
            'title' => is_string($page['title'] ?? null) ? $page['title'] : $emptyValue['title'],
            'body' => is_array($body) ? $body : $emptyValue['body'],
        ];
    }
}
