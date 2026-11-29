<?php

use App\Models\Branch;
use App\Models\BranchDeliveryArea;
use App\Models\DeliveryArea;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "pest()" function to bind different classes or traits.
|
*/

pest()->extend(TestCase::class)
 // ->use(RefreshDatabase::class)
    ->in('Feature');

/*
|--------------------------------------------------------------------------
| Expectations
|--------------------------------------------------------------------------
|
| When you're writing tests, you often need to check that values meet certain conditions. The
| "expect()" function gives you access to a set of "expectations" methods that you can use
| to assert different things. Of course, you may extend the Expectation API at any time.
|
*/

expect()->extend('toBeOne', function () {
    return $this->toBe(1);
});

/*
|--------------------------------------------------------------------------
| Functions
|--------------------------------------------------------------------------
|
| While Pest is very powerful out-of-the-box, you may have some testing code specific to your
| project that you don't want to repeat in every file. Here you can also expose helpers as
| global functions to help you to reduce the number of lines of code in your test files.
|
*/

function something()
{
    // ..
}

/**
 * Gives a branch a published delivery area (Babylon → test district) so delivery orders can be
 * placed in tests. Returns the area id to send as delivery_area_id.
 */
function deliverableAreaId(Branch $branch, int $fee = 0): string
{
    $governorate = DeliveryArea::firstOrCreate(
        ['slug' => 'iq-babylon'],
        ['name_ar' => 'بابل', 'type' => 'governorate', 'verification_status' => 'verified'],
    );
    $district = DeliveryArea::firstOrCreate(
        ['slug' => 'test-district'],
        ['parent_id' => $governorate->id, 'name_ar' => 'قضاء تجريبي', 'type' => 'district', 'verification_status' => 'verified'],
    );

    BranchDeliveryArea::updateOrCreate(
        ['branch_id' => $branch->id, 'delivery_area_id' => $district->id],
        ['is_enabled' => true, 'delivery_fee' => $fee],
    );

    return $district->id;
}
