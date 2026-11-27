<?php

use App\Http\Middleware\EnsurePlanAllowsTables;
use App\Http\Middleware\EnsurePlatformAdmin;
use App\Http\Middleware\EnsureSubscriptionAllowsManagement;
use App\Http\Middleware\RejectPlatformAdminOnRestaurantRoutes;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        channels: __DIR__.'/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'role' => "\App\Http\Middleware\RoleMiddleWare",
            'platform.admin' => EnsurePlatformAdmin::class,
            'plan.tables' => EnsurePlanAllowsTables::class,
        ]);

        // Platform-admin tokens are only valid on /api/platform-admin/* routes.
        $middleware->appendToGroup('api', RejectPlatformAdminOnRestaurantRoutes::class);

        // Free-plan restaurants are read-only (except a small allow-list).
        $middleware->appendToGroup('api', EnsureSubscriptionAllowsManagement::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*'),
        );
    })->create();
