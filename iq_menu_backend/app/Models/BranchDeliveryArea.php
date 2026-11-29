<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BranchDeliveryArea extends Model
{
    use HasUlids;

    protected $fillable = [
        'branch_id',
        'delivery_area_id',
        'delivery_fee',
        'is_enabled',
    ];

    protected function casts(): array
    {
        return [
            'delivery_fee' => 'integer',
            'is_enabled' => 'boolean',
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
