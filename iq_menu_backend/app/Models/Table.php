<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Table extends Model
{
    use HasUlids;
    protected $fillable = [
        'branch_id',
        'table_number',
        'qr_code',
    ];

    /**
     * Public URL encoded in a table's QR code, e.g. https://eatro.org/t/{token}.
     */
    public static function qrUrlFor(string $token): string
    {
        return config('app.frontend_url')."/t/{$token}";
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function orders(): HasMany 
    {
        return $this->hasMany(Order::class);
    }
}
