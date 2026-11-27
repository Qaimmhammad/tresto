<?php

namespace App\Exceptions;

use App\Enums\RestaurantUnavailableReason;
use Illuminate\Http\JsonResponse;
use RuntimeException;

/**
 * Thrown when an order (or order quote) targets a restaurant that is not accepting orders.
 */
class RestaurantUnavailableException extends RuntimeException
{
    public function __construct(public readonly RestaurantUnavailableReason $reason)
    {
        parent::__construct($reason->message());
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'code' => 'restaurant_unavailable',
            'reason' => $this->reason->value,
        ], 409);
    }
}
