<?php

namespace App\Exceptions;

use App\Enums\PlanResource;
use App\Enums\SubscriptionType;
use Illuminate\Http\JsonResponse;
use RuntimeException;

/**
 * Thrown when creating a resource would exceed the restaurant's plan limit.
 */
class PlanLimitReachedException extends RuntimeException
{
    public function __construct(
        public readonly PlanResource $resource,
        public readonly int $limit,
        public readonly SubscriptionType $subscriptionType,
    ) {
        parent::__construct("Your {$subscriptionType->value} plan allows up to {$limit} {$resource->value}.");
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'code' => 'plan_limit_reached',
            'resource' => $this->resource->value,
            'limit' => $this->limit,
            'subscription_type' => $this->subscriptionType->value,
        ], 403);
    }
}
