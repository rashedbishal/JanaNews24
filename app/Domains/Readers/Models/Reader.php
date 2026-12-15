<?php

namespace App\Domains\Readers\Models;

use App\Domains\Engagement\Models\Bookmark;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Media\Models\Media;
use App\Domains\Readers\Notifications\ReaderPasswordReset;
use App\Domains\Readers\Notifications\ReaderVerifyEmail;
use Database\Factories\ReaderFactory;
use Illuminate\Auth\MustVerifyEmail as MustVerifyEmailTrait;
use Illuminate\Contracts\Auth\MustVerifyEmail as MustVerifyEmailContract;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[UseFactory(ReaderFactory::class)]
class Reader extends Authenticatable implements MustVerifyEmailContract
{
    /** @use HasFactory<ReaderFactory> */
    use HasFactory, MustVerifyEmailTrait, Notifiable, SoftDeletes;

    protected $authPasswordName = 'password_hash';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'phone',
        'password_hash',
        'avatar_media_id',
        'is_active',
        'email_verified_at',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password_hash',
        'remember_token',
    ];

    /**
     * @return BelongsTo<Media, $this>
     */
    public function avatar(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'avatar_media_id');
    }

    /**
     * @return HasMany<Bookmark, $this>
     */
    public function bookmarks(): HasMany
    {
        return $this->hasMany(Bookmark::class);
    }

    /**
     * @return HasMany<Comment, $this>
     */
    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    /**
     * @return HasMany<Media, $this>
     */
    public function uploadedMedia(): HasMany
    {
        return $this->hasMany(Media::class, 'uploaded_by_reader_id');
    }

    /**
     * @return HasMany<ReaderVerificationCode, $this>
     */
    public function verificationCodes(): HasMany
    {
        return $this->hasMany(ReaderVerificationCode::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'password_hash' => 'hashed',
            'is_active' => 'boolean',
            'email_verified_at' => 'datetime',
        ];
    }

    public function sendEmailVerificationNotification(): void
    {
        $this->notify(new ReaderVerifyEmail);
    }

    public function sendPasswordResetNotification($token): void
    {
        $this->notify(new ReaderPasswordReset((string) $token));
    }
}
