# Delivery areas rewrite: design

Date: 2026-12-05. Status: approach A approved by the user.

## Intent
Replace the old delivery-area feature (any-depth catalog, verification statuses, PHP import files,
governorate config, OSM research) with a simple, platform-managed list built from the user's JSON
of Babil districts and their neighborhoods. Restaurant admins only pick which areas each branch
delivers to and the price. Adding areas to a branch must take very few steps. Not live yet, so all
old area data and branch settings may be dropped.

## Goals
- `delivery_areas`: two levels: district (parent, `parent_id = null`) → neighborhood (child).
  Kept in the JSON's order (`sort_order`).
- Seeded from `database/data/delivery-areas.json` (the user's JSON), idempotent.
- Platform admins: full CRUD (add district, add neighborhood, rename, move up/down, delete).
  Only `platform.admin` routes; new platform-admin page.
- Restaurant admin per branch: enable a district with one price (covers all its neighborhoods), and
  optionally override a neighborhood (own price, or turned off). Everything saved in one request.
  "Copy from another branch" fills the form from another branch.
- Inheritance (order time, quote, customer list): neighborhood's own setting wins; otherwise the
  district's enabled setting; otherwise no delivery. Customers only pick neighborhoods.
- Order keeps its snapshot (`delivery_area_name` = "district - neighborhood", `delivery_fee`);
  `orders.delivery_area_id` points at the new table, null on delete.

## Non-goals
Verification/review statuses, English names, slugs, OSM attribution, deeper levels, import command.

## Approaches
- **A (picked):** parent/child table + inheritance resolved at read time. Changing a district price
  updates every neighborhood without its own price.
- B: copy the district price into every neighborhood. Rejected: no real inheritance, cannot tell
  custom from copied prices.
- C: flat list with a city text column. Rejected: no parent/child.

## Decisions (my calls)
- A new migration drops the old tables and creates the new ones (the server already ran the old
  migrations); the old migration files stay as history.
- The public/order API keeps the field name `delivery_area_id` so orders, quotes and promo codes
  keep working.
- Branch settings are managed by the restaurant admin only (same rule as the delivery on/off switch);
  branch managers can no longer change them.
- Endpoints: `GET /branches/{branch}/delivery-areas` (customer list), `GET|PUT
  /branches/{branch}/delivery-settings` (restaurant admin, PUT replaces all of the branch's settings),
  `GET|POST /platform-admin/delivery-areas`, `PATCH|DELETE /platform-admin/delivery-areas/{area}`,
  `POST /platform-admin/delivery-areas/{area}/move`.
- Fees: whole dinars, 0 – 1,000,000.
- Logo: header and favicon use `EATRO-RED-LOGO.png`; the old white logo is removed.
- `.playwright-mcp/` goes into `.gitignore`.
