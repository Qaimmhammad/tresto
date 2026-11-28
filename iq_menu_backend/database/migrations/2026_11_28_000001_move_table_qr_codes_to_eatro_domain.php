<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The site moved from tresto.strangled.net to the domain in FRONTEND_URL.
 * Rewrite the URLs already stored in tables.qr_code so dashboards show and
 * print QR codes that point at the new domain.
 */
return new class extends Migration
{
    private const OLD_PREFIX = 'https://tresto.strangled.net/';

    public function up(): void
    {
        $this->replacePrefix(self::OLD_PREFIX, config('app.frontend_url').'/');
    }

    public function down(): void
    {
        $this->replacePrefix(config('app.frontend_url').'/', self::OLD_PREFIX);
    }

    private function replacePrefix(string $from, string $to): void
    {
        if ($from === $to) {
            return;
        }

        DB::table('tables')
            ->where('qr_code', 'like', $from.'%')
            ->orderBy('id')
            ->each(function (object $table) use ($from, $to) {
                DB::table('tables')
                    ->where('id', $table->id)
                    ->update(['qr_code' => $to.substr($table->qr_code, strlen($from))]);
            });
    }
};
