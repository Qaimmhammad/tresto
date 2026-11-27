<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * The only way to create platform admins: there is no API endpoint for it.
 * The password is generated here, stored only as a hash, and printed exactly once.
 */
#[Signature('platform-admin:create
    {user_name : Login username of the platform admin}
    {--name= : Display name (defaults to the username)}
    {--reset : Generate a new password for an existing platform admin and sign them out everywhere}')]
#[Description('Create a platform admin account (or reset its password) with a strong generated password')]
class CreatePlatformAdmin extends Command
{
    public function handle(): int
    {
        $userName = trim((string) $this->argument('user_name'));
        $name = trim((string) ($this->option('name') ?: $userName));

        if (! preg_match('/^[A-Za-z0-9_.-]{3,50}$/', $userName)) {
            $this->error('The username must be 3-50 characters: letters, digits, ".", "_" or "-".');

            return self::FAILURE;
        }

        $password = Str::password(24);
        $existing = User::where('user_name', $userName)->first();

        if ($existing && ! $existing->isPlatformAdmin()) {
            $this->error("The username \"{$userName}\" already belongs to a restaurant user. Choose another one.");

            return self::FAILURE;
        }

        if ($existing && ! $this->option('reset')) {
            $this->error("Platform admin \"{$userName}\" already exists. Use --reset to generate a new password.");

            return self::FAILURE;
        }

        DB::transaction(function () use ($existing, $userName, $name, $password) {
            if ($existing) {
                $existing->forceFill(['password' => Hash::make($password)])->save();
                $existing->tokens()->delete();

                return;
            }

            User::create([
                'name' => $name,
                'user_name' => $userName,
                'password' => Hash::make($password),
                'role' => User::ROLE_PLATFORM_ADMIN,
                'restaurant_id' => null,
                'branch_id' => null,
            ]);
        });

        $this->info($existing ? 'Platform admin password reset.' : 'Platform admin created.');
        $this->line("  Username: {$userName}");
        $this->line("  Password: {$password}");
        $this->warn('Store this password now; it is not saved anywhere in plain text and will not be shown again.');

        return self::SUCCESS;
    }
}
