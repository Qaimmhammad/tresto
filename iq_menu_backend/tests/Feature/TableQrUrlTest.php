<?php

use App\Models\Branch;
use App\Models\Restaurant;
use App\Models\Table;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->restaurant = Restaurant::create(['name' => 'QR Place', 'slug' => 'qr-place']);
    $this->branch = Branch::create(['name' => 'Main', 'address' => 'Street', 'restaurant_id' => $this->restaurant->id]);
});

it('builds table QR urls from the configured frontend url', function () {
    config(['app.frontend_url' => 'https://example.test']);

    expect(Table::qrUrlFor('01ABC'))->toBe('https://example.test/t/01ABC');
});

it('resolves a table whose QR code uses the current domain', function () {
    $table = Table::create([
        'branch_id' => $this->branch->id, 'table_number' => '1', 'qr_code' => Table::qrUrlFor('newtoken'),
    ]);

    $this->getJson('/api/t/newtoken/menu')
        ->assertOk()
        ->assertJsonPath('data.table_id', $table->id)
        ->assertJsonPath('data.restaurant_slug', 'qr-place');
});

it('still resolves a table whose QR code was stored with a previous domain', function () {
    $table = Table::create([
        'branch_id' => $this->branch->id, 'table_number' => '1', 'qr_code' => 'https://old-domain.example/t/oldtoken',
    ]);

    $this->getJson('/api/t/oldtoken/menu')
        ->assertOk()
        ->assertJsonPath('data.table_id', $table->id);
});

it('rejects tokens containing LIKE wildcards', function () {
    Table::create([
        'branch_id' => $this->branch->id, 'table_number' => '1', 'qr_code' => Table::qrUrlFor('sometoken'),
    ]);

    $this->getJson('/api/t/'.rawurlencode('%').'/menu')->assertNotFound();
    $this->getJson('/api/t/some_oken/menu')->assertNotFound();
});
