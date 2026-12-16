# Order-type discounts — design

## Intent
Restaurant owners can limit a meal discount or a promo code to specific order types
(delivery, pickup, dine-in), e.g. "20% off for delivery only", to steer customers
toward a way of ordering.

## Goals
- Meal discounts (`Discount`) and promo codes (`PromoCode`) both get an
  "applies to" set of order types: any non-empty subset of `OrderType`
  (`pickup`, `delivery`, `dine_in`).
- Default and backfill: all types. Existing discounts and codes behave exactly as today.
- Owner dashboard (offers page dialogs): three checkboxes, all checked by default;
  at least one required. List rows show the selected types when not all.
- Public menu: an all-types discount shows the struck-through price as today. A discount
  limited to some types shows a badge naming the types (e.g. "خصم 20% للتوصيل") and the
  normal price, not a discounted one.
- Checkout: pricing (quote and order creation) takes the order type. Meal discounts only
  apply when they cover it; the price updates when the customer changes the order type.
  A promo code that does not cover the order type is rejected with a clear message.
- One discount per meal **per order type**: the overlap/replace rule in
  `DiscountController` only conflicts when date windows overlap AND the order-type sets
  intersect. A meal may have a delivery discount and a separate dine-in discount at once.

## Non-goals
- "Buy X meals" / Nth-order discounts.
- Per-branch discounts.

## Approaches
1. **JSON `order_types` column on `discounts` and `promo_codes`** (chosen). Small, matches
   how `allowed_order_types` is already stored on restaurants/branches, easy to validate
   against the enum.
2. Pivot table discount↔order_type. More normalized but heavier for a fixed 3-value enum.
3. Separate discount records per type. Clutters the owner UI and duplicates data.

## Builder's calls
- Exact menu badge wording/placement, and how the public meal payload exposes a
  type-limited discount (e.g. `discounted_price` equal to `price` plus `active_discount.order_types`).
- When a meal has several type-limited discounts, which one the menu badge shows.
- Quote endpoint gets `order_type` (optional for back-compat; without it, only
  all-types discounts apply).
- Tests in `DiscountsAndPromoCodesTest` style covering each rule above.
