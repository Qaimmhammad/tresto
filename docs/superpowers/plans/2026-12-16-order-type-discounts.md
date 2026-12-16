# Order-Type Discounts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let owners limit meal discounts and promo codes to chosen order types (pickup, delivery, dine-in).

**Architecture:** A non-null JSON `order_types` column on `discounts` and `promo_codes` (backfilled to all three types). `OrderPricingService::calculate()` gains an `orderType` argument; meal discounts and promo codes are filtered by it. The overlap rule becomes "same meal + overlapping dates + intersecting order types". The public menu shows a struck-through price only for all-types discounts, and a type-labelled badge otherwise. The dashboard gets checkboxes, and checkout sends the order type with each quote.

**Tech Stack:** Laravel 12 + Pest (`iq_menu_backend`), Next.js + TypeScript (`tresto-frontend`).

**Spec:** `docs/superpowers/specs/2026-12-16-order-type-discounts-design.md`

## Global Constraints

- Order type values are exactly `OrderType` enum values: `pickup`, `delivery`, `dine_in` (`app/Enums/OrderType.php`; frontend `OrderType` / `ORDER_TYPE_LABELS` in `src/models/restaurant-account.ts`).
- `order_types` is a non-empty, distinct subset of those values. Default and backfill: all three. Existing discounts and promo codes must behave exactly as before.
- All owner and customer-facing copy is Arabic and reuses `ORDER_TYPE_LABELS`.
- Backend tests: `cd iq_menu_backend && php artisan test --filter=<name>`. Frontend check: `cd tresto-frontend && npx tsc --noEmit && npm run lint`.
- The working tree has unrelated uncommitted changes (categories sort work). Commit only the files you touch, by path: `git commit -m "..." -- <paths>`.

## Review Focus

1. **A PATCH that omits `order_types`** must keep the stored value, not reset it to all types. Covered by a test in Task 1.
2. **A quote request without `order_type`** (an older frontend tab still open) must still succeed. It applies only all-types discounts and all-types promo codes. Covered by a test in Task 3.
3. **A dine-in order through the table flow** (`createDineIn`) must receive dine-in discounts. Covered by a test in Task 3.
4. **A delivery-only discount and a dine-in-only discount on the same meal at the same dates** must both be allowed. A delivery-only discount next to an existing all-types discount must be rejected. Covered by tests in Task 2.
5. **A promo code applied at checkout, after which the customer switches order type to one the code doesn't cover,** must show the error and not keep a stale discounted total. Covered by a manual check in Task 6.

---

### Task 1: `order_types` on discounts and promo codes (storage + validation)

**Files:**
- Create: `iq_menu_backend/database/migrations/2026_12_16_000001_add_order_types_to_discounts_and_promo_codes.php`
- Modify: `iq_menu_backend/app/Models/Discount.php`, `app/Models/PromoCode.php`, `app/Http/Requests/StoreDiscountRequest.php`, `app/Http/Requests/StorePromoCodeRequest.php`
- Test: `iq_menu_backend/tests/Feature/OrderTypeDiscountsTest.php` (new; reuse the helpers from `DiscountsAndPromoCodesTest.php`, which are global Pest functions: `createRestaurantSetup`, `createMeal`, `createDiscount`, `createPromoCode`, `placeOrder`)

**Interfaces:**
- Produces: `Discount::$order_types` and `PromoCode::$order_types` cast to `array`, default `['pickup','delivery','dine_in']`. Also `Discount::ALL_ORDER_TYPES` (array of `OrderType` values, derived from `OrderType::cases()`), and on both models `appliesToOrderType(?string $orderType): bool` (null → true only when all types are covered) and `coversAllOrderTypes(): bool`.

- [ ] **Step 1: Write failing tests**

```php
it('defaults discounts and promo codes to all order types', function () {
    Sanctum::actingAs($this->setup['admin']);
    $this->postJson('/api/discounts', ['name' => 'D', 'type' => 'fixed', 'value' => 100])
        ->assertCreated()->assertJsonPath('data.order_types', ['pickup', 'delivery', 'dine_in']);
    $this->postJson('/api/promo-codes', ['code' => 'ALL', 'type' => 'fixed', 'value' => 100])
        ->assertCreated()->assertJsonPath('data.order_types', ['pickup', 'delivery', 'dine_in']);
});

it('stores a chosen subset of order types and keeps it on partial updates', function () {
    Sanctum::actingAs($this->setup['admin']);
    $id = $this->postJson('/api/discounts', ['name' => 'D', 'type' => 'fixed', 'value' => 100, 'order_types' => ['delivery']])
        ->assertCreated()->json('data.id');
    $this->patchJson("/api/discounts/{$id}", ['value' => 200])
        ->assertOk()->assertJsonPath('data.order_types', ['delivery']);
});

it('rejects empty, unknown or duplicate order types', function (array $orderTypes) {
    Sanctum::actingAs($this->setup['admin']);
    $this->postJson('/api/discounts', ['name' => 'D', 'type' => 'fixed', 'value' => 100, 'order_types' => $orderTypes])
        ->assertUnprocessable()->assertJsonValidationErrors('order_types');
    $this->postJson('/api/promo-codes', ['code' => 'X1', 'type' => 'fixed', 'value' => 100, 'order_types' => $orderTypes])
        ->assertUnprocessable()->assertJsonValidationErrors('order_types');
})->with([[[]], [['takeaway']], [['delivery', 'delivery']]]);
```

For the duplicate case, the error key may be `order_types.1`. If so, assert `assertJsonValidationErrors('order_types.1')` for that dataset, or add a `distinct` check that reports on `order_types`. Pick one and keep it consistent.

- [ ] **Step 2: Run and see them fail.** Run `php artisan test --filter=OrderTypeDiscountsTest`. Expected: FAIL, because `order_types` is missing from the JSON.

- [ ] **Step 3: Implement the change**
  - The migration adds a `json('order_types')` column to both tables. Backfill existing rows with `["pickup","delivery","dine_in"]`, then make the column non-null. `down()` drops both columns.
  - On both models: add the field to `$fillable`, the `'array'` cast, and the default in `$attributes` as a JSON string. Add the methods listed in Interfaces.
  - In both requests: `'order_types' => ['sometimes', 'array', 'min:1']` and `'order_types.*' => ['required', 'distinct', Rule::enum(OrderType::class)]`. Normalize the stored order to the enum's case order (`pickup, delivery, dine_in`) in `prepareForValidation` or in the model setter, so JSON equality checks are stable.

- [ ] **Step 4: Run the tests and confirm they pass,** along with `--filter=DiscountsAndPromoCodesTest` (no regressions).

- [ ] **Step 5: Commit** the migration, both models, both requests and the test file by path, with the message "Add order_types to discounts and promo codes".

### Task 2: Overlap rule per order type

**Files:**
- Modify: `iq_menu_backend/app/Services/DiscountService.php` (`assertNoOverlappingDiscounts`, `replaceMealDiscount`), and `app/Models/Discount.php` (`scopeOverlapping`)
- Test: `tests/Feature/OrderTypeDiscountsTest.php`

**Interfaces:**
- Consumes: `Discount::$order_types` (Task 1).
- Produces: `Discount::scopeOverlapping(Builder $q, ?Carbon $startsAt, ?Carbon $endsAt, array $orderTypes)`. It also matches when the order-type sets intersect, which is an OR of `whereJsonContains('discounts.order_types', $type)` over each type.

- [ ] **Step 1: Write failing tests**

```php
it('allows discounts for different order types on the same meal and period', function () {
    $meal = createMeal($this->setup, 1000);
    createDiscount($this->setup, ['order_types' => ['delivery']])->meals()->attach($meal);
    Sanctum::actingAs($this->setup['admin']);

    $this->postJson('/api/discounts', ['name' => 'Dine', 'type' => 'fixed', 'value' => 100,
        'order_types' => ['dine_in'], 'meal_ids' => [$meal->id]])->assertCreated();
    $this->postJson('/api/discounts', ['name' => 'All', 'type' => 'fixed', 'value' => 100,
        'meal_ids' => [$meal->id]])->assertUnprocessable()->assertJsonValidationErrors('meal_ids');
    $this->postJson('/api/discounts', ['name' => 'Del+Pick', 'type' => 'fixed', 'value' => 100,
        'order_types' => ['pickup', 'delivery'], 'meal_ids' => [$meal->id]])->assertUnprocessable();
});

it('replaces only the meal discounts whose order types intersect', function () {
    $meal = createMeal($this->setup, 1000);
    $delivery = createDiscount($this->setup, ['order_types' => ['delivery']]);
    $dineIn = createDiscount($this->setup, ['order_types' => ['dine_in']]);
    $delivery->meals()->attach($meal);
    $dineIn->meals()->attach($meal);
    $newDelivery = createDiscount($this->setup, ['order_types' => ['delivery', 'pickup']]);
    Sanctum::actingAs($this->setup['admin']);

    $this->putJson(route('meals.discount.replace', $meal), ['discount_id' => $newDelivery->id])->assertOk();

    expect($meal->discounts()->pluck('discounts.id')->sort()->values()->all())
        ->toEqual(collect([$dineIn->id, $newDelivery->id])->sort()->values()->all());
});
```

Check the HTTP verb of `meals.discount.replace` in `routes/api.php` (line ~260) and use it.

- [ ] **Step 2: Run and see them fail.**
- [ ] **Step 3: Implement.** Pass `$discount->order_types` into `overlapping(...)` at both call sites. Update the validation message to say "...in the same period for the same order type".
- [ ] **Step 4: Run** `OrderTypeDiscountsTest` and `DiscountsAndPromoCodesTest`. Expected: all pass (existing overlap tests use all-types discounts, so they still conflict).
- [ ] **Step 5: Commit** with the message "Check discount overlaps per order type".

### Task 3: Pricing by order type (orders + quote)

**Files:**
- Modify: `iq_menu_backend/app/Services/OrderPricingService.php`, `app/Models/Meal.php` (`currentDiscount`), `app/Services/OrderService.php` (the `calculate` call in `createOrder`, ~line 162), `app/Http/Controllers/PromoCodeController.php` (`quote`), and `app/Http/Requests/QuoteOrderRequest.php`
- Test: `tests/Feature/OrderTypeDiscountsTest.php`

**Interfaces:**
- Consumes: `appliesToOrderType()` (Task 1).
- Produces:
  - `OrderPricingService::calculate(..., ?string $orderType = null)`.
  - `Meal::currentDiscount(?string $orderType = null): ?Discount`. Null means only all-types discounts qualify.
  - The quote request accepts an optional `order_type` (`Rule::enum(OrderType::class)`).
  - A promo code that doesn't cover the order type throws `ValidationException` on `promo_code` with the message `This promo code is not available for this order type.`

- [ ] **Step 1: Write failing tests**

```php
it('applies a meal discount only to its order types', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 20, 'order_types' => ['delivery']])->meals()->attach($meal);

    $response = placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]])->assertCreated(); // pickup
    expect($response->json('data.total_price'))->toBe(10000);
});

it('uses the discount matching the order type when a meal has several', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 10, 'order_types' => ['pickup']])->meals()->attach($meal);
    createDiscount($this->setup, ['value' => 30, 'order_types' => ['delivery']])->meals()->attach($meal);

    $response = placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]])->assertCreated();
    expect($response->json('data.total_price'))->toBe(9000);
});

it('rejects a promo code for an order type it does not cover', function () {
    $meal = createMeal($this->setup, 10000);
    createPromoCode($this->setup, ['code' => 'DEL', 'order_types' => ['delivery']]);

    placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]], ['promo_code' => 'DEL'])
        ->assertUnprocessable()->assertJsonValidationErrors('promo_code');
});

it('quotes by order type and treats a missing order type as all-types only', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 20, 'order_types' => ['pickup']])->meals()->attach($meal);
    $url = "/api/restaurants/{$this->setup['restaurant']->id}/orders/quote";
    $items = [['meal_id' => $meal->id, 'quantity' => 1]];

    $this->postJson($url, ['items' => $items, 'order_type' => 'pickup'])->assertOk()->assertJsonPath('data.total_price', 8000);
    $this->postJson($url, ['items' => $items, 'order_type' => 'delivery'])->assertOk()->assertJsonPath('data.total_price', 10000);
    $this->postJson($url, ['items' => $items])->assertOk()->assertJsonPath('data.total_price', 10000);
});

it('applies dine-in discounts to table orders', function () {
    // Build a Table for $this->setup['branch'] and post to the dine-in endpoint the same way the
    // existing dine-in tests do (find them with: grep -rn "storeDineIn\|dine-in" tests/Feature).
    // A meal with a 20% ['dine_in'] discount, at 10000, must total 8000.
});
```

Write the dine-in test body from the existing dine-in test setup. The assertion that a 10000 meal with a 20% dine-in discount totals 8000 is the required part.

- [ ] **Step 2: Run and see them fail.**
- [ ] **Step 3: Implement.**
  - `currentDiscount($orderType)` filters the loaded discounts with `appliesToOrderType($orderType)` before taking the latest.
  - `calculate()` passes `$orderType` through. In `resolvePromoCode`, after the inactive/expired check, reject codes where `! $promoCode->appliesToOrderType($orderType)`.
  - `OrderService::createOrder` already has `$orderType` in scope, so pass it in.
  - `quote` passes `$request->validated('order_type')`.
- [ ] **Step 4: Run** both test files. Expected: all pass. The existing quote test sends no `order_type` and uses all-types data, so it is unchanged.
- [ ] **Step 5: Commit** with the message "Price meal discounts and promo codes by order type".

### Task 4: Public menu payload

**Files:**
- Modify: `iq_menu_backend/app/Models/Meal.php` (`withDiscountedPrice`)
- Test: `tests/Feature/OrderTypeDiscountsTest.php`

**Interfaces:**
- Produces: `discounted_price` reflects only an all-types discount. `active_discount` adds `order_types`. When there's no all-types discount, `active_discount` is the most recent type-limited discount, and `discounted_price` equals `price`.

- [ ] **Step 1: Write the failing test**

```php
it('shows type-limited discounts on the menu without lowering the price', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 25, 'order_types' => ['delivery']])->meals()->attach($meal);

    $this->getJson("/api/restaurant/public-data?slug={$this->setup['restaurant']->slug}")
        ->assertOk()
        ->assertJsonPath('meals.0.discounted_price', 10000)
        ->assertJsonPath('meals.0.active_discount.value', 25)
        ->assertJsonPath('meals.0.active_discount.order_types', ['delivery']);
});
```

- [ ] **Step 2: Run and see it fail.**
- [ ] **Step 3: Implement.** `$all = $this->currentDiscount(null)`. `$shown = $all ?? <latest currently-active discount from the loaded relation>`. The price uses `$all` only. Add `'order_types'` to the `only([...])` list.
- [ ] **Step 4: Run** both test files. Expected: pass (`shows discounted prices on the public menu` is unchanged).
- [ ] **Step 5: Commit** with the message "Expose discount order types on the public menu".

### Task 5: Owner dashboard (offers page)

**Files:**
- Modify: `tresto-frontend/src/models/discount-model.ts`, `src/models/promo-code-model.ts`, `src/api/discounts/discounts.ts`, `src/api/promo-codes/promo-codes.ts` (map `order_types` ↔ `orderTypes`), `src/app/dashboard/offers/discount-form-dialog.tsx`, `promo-code-form-dialog.tsx`, `offers-client.tsx`, `offer-helpers.ts`, `actions.ts`
- Create: `src/app/dashboard/offers/order-types-field.tsx`

**Interfaces:**
- Produces: `orderTypes: OrderType[]` on `Discount` and `PromoCode`. Also `OrderTypesField({ value: OrderType[]; onChange: (v: OrderType[]) => void; error?: string })`, with three checkboxes labelled from `ORDER_TYPE_LABELS` under the heading "يطبق على" ("applies to"). And `formatOrderTypes(types: OrderType[]): string | null` in `offer-helpers.ts`, which returns null when all three are selected, otherwise the labels joined with "، ".

- [ ] **Step 1: Add the model fields and API mapping.** Requests send `order_types`.
- [ ] **Step 2: Build `OrderTypesField`,** following the checkbox/field styling already used in `discount-form-dialog.tsx`. Use it in both dialogs. The default is all three (or the existing value when editing). Client-side, an empty selection gives the error "اختر نوع طلب واحد على الأقل." ("Choose at least one order type.").
- [ ] **Step 3: Show `formatOrderTypes(...)`** in the list rows in `offers-client.tsx` when it isn't null.
- [ ] **Step 4: Add an Arabic fallback for `order_types`** in `actions.ts`'s field-error map ("أنواع الطلب غير صالحة." — "The order types are invalid."). Add the new overlap message to the `meal_ids` mapping if that field has message-specific handling.
- [ ] **Step 5: Verify.** Run `npx tsc --noEmit && npm run lint`: no new errors. In the running app, create a delivery-only discount, reload, and confirm the checkboxes and the list label persist.
- [ ] **Step 6: Commit** with the message "Let owners choose order types for discounts and promo codes".

### Task 6: Menu badge and checkout

**Files:**
- Modify: `tresto-frontend/src/models/meal-model.ts` (`MealActiveDiscount.orderTypes?: OrderType[]`), `src/helpers/meal-discount.ts` (`toMealActiveDiscount`, `getDiscountBadgeLabel`), `src/api/meals/meals.ts`, `src/app/r/[restaurantSlug]/public-menu-client.tsx`, `src/app/components/meal-details-client.tsx`, `src/api/orders/orders.ts` (`QuoteOrderPayload.orderType`), `src/app/stores/quote-order-action.ts` (if it reshapes the payload), `src/app/components/promo-code-section.tsx`, `src/app/r/[restaurantSlug]/checkout/page.tsx`, and `src/app/t/[tableUlid]/checkout/checkout-page.tsx`

**Interfaces:**
- Consumes: `active_discount.order_types` (Task 4), quote `order_type` (Task 3), and the promo message `This promo code is not available for this order type.`
- Produces: `PromoCodeSection` gets a new required prop `orderType: OrderType`.

- [ ] **Step 1: Badge.** `getDiscountBadgeLabel` adds " لـ" + the labels joined with " و" when `orderTypes` doesn't cover all three, e.g. "خصم 20% لـتوصيل" ("20% off for delivery"). Adjust the wording to read naturally: use "للتوصيل" ("for delivery"), "للاستلام" ("for pickup"), and "داخل المطعم" ("dine-in") via a small local map. Where the menu and meal details show a struck-through price, show it only when `discountedPrice < price` (already true via `getEffectiveMealPrice`). Make sure the badge still renders when the price isn't lowered.
- [ ] **Step 2: Checkout.** Pass `orderType` into `PromoCodeSection`: the restaurant checkout uses its existing `orderType` (`page.tsx:165`), and the table checkout uses `"dine_in"`. Include `orderType` in the quote payload and in the effect dependencies, so changing it re-quotes.
- [ ] **Step 3: Promo error.** If the re-quote rejects the applied code, clear the applied code and show the message. Translate the new backend message into Arabic in the same place `promo-code-section.tsx` handles the other promo messages: "هذا الكود غير متاح لنوع الطلب المختار." ("This code isn't available for the chosen order type.").
- [ ] **Step 4: Verify.** Run `npx tsc --noEmit && npm run lint`. Then check by hand in the running app:
  1. A delivery-only 20% discount shows its badge on the menu at the normal price.
  2. In checkout, switching pickup → delivery updates the total.
  3. A delivery-only promo code applied on delivery is removed with the Arabic message after switching to pickup.
  4. A table (dine-in) checkout gets a dine-in-only discount.
- [ ] **Step 5: Commit** with the message "Show order-type discounts on the menu and price checkout by order type".
