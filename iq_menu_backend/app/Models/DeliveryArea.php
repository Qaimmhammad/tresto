<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * One entry of the shared geographical catalog. Only verified + active entries ("published")
 * are visible to restaurants and customers; pending entries wait for platform review.
 */
class DeliveryArea extends Model
{
    use HasUlids;

    public const STATUS_PENDING = 'pending';

    public const STATUS_VERIFIED = 'verified';

    public const STATUS_REJECTED = 'rejected';

    public const STATUSES = [self::STATUS_PENDING, self::STATUS_VERIFIED, self::STATUS_REJECTED];

    public const TYPES = ['governorate', 'district', 'subdistrict', 'city', 'neighborhood', 'locality'];

    protected $fillable = [
        'parent_id',
        'name_ar',
        'name_en',
        'slug',
        'type',
        'source',
        'source_reference',
        'review_notes',
        'verification_status',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    /**
     * @param  Builder<DeliveryArea>  $query
     */
    public function scopePublished(Builder $query): void
    {
        $query->where('verification_status', self::STATUS_VERIFIED)->where('is_active', true);
    }

    public function isPublished(): bool
    {
        return $this->verification_status === self::STATUS_VERIFIED && $this->is_active;
    }
}
