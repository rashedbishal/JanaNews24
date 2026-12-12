<?php

namespace App\Domains\Engagement\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $email
 * @property string|null $name
 * @property bool $is_active
 * @property string|null $confirmation_token
 * @property string $unsubscribe_token
 * @property Carbon|null $confirmed_at
 * @property Carbon|null $consented_at
 * @property Carbon|null $unsubscribed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class NewsletterSubscriber extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'email',
        'name',
        'is_active',
        'confirmation_token',
        'unsubscribe_token',
        'confirmed_at',
        'consented_at',
        'unsubscribed_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'confirmed_at' => 'datetime',
            'consented_at' => 'datetime',
            'unsubscribed_at' => 'datetime',
        ];
    }
}
