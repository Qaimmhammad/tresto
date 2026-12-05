<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A branch's setting for one area. On a district: delivers to all its neighborhoods at this fee.
 * On a neighborhood: overrides the district (own fee, or is_enabled = false to skip it).
 */
class BranchDeliveryArea extends Model
{
    use HasUlids;

    protected $fillable = [
        'branch_id',
        'delivery_area_id',
        'is_enabled',
        'delivery_fee',
    ];

    protected function casts(): array
    {
        return [
            'is_enabled' => 'boolean',
            'delivery_fee' => 'integer',
        ];
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function deliveryArea(): BelongsTo
    {
        return $this->belongsTo(DeliveryArea::class);
    }
}
