<?php

namespace App\Domains\Readers\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property Carbon $expires_at
 * @property Carbon $last_sent_at
 * @property Carbon|null $consumed_at
 * @property int $attempts
 * @property string $code_hash
 */
class ReaderVerificationCode extends Model
{
    protected $fillable = [
        'reader_id',
        'purpose',
        'code_hash',
        'expires_at',
        'attempts',
        'consumed_at',
        'last_sent_at',
        'ip_hash',
    ];

    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'consumed_at' => 'datetime',
            'last_sent_at' => 'datetime',
            'attempts' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Reader, $this>
     */
    public function reader(): BelongsTo
    {
        return $this->belongsTo(Reader::class);
    }
}
