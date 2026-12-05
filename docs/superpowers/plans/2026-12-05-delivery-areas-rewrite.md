# Delivery Areas Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the old delivery-area catalog with a two-level district → neighborhood list (seeded from JSON), platform-admin CRUD, and a one-screen branch pricing flow with district → neighborhood inheritance.

**Architecture:** Laravel API (`iq_menu_backend`) owns the tables, inheritance resolution (`DeliveryCoverageService`) and endpoints; Next.js (`tresto-frontend`) gets a rewritten branch settings page, a new platform-admin page, and a two-step checkout picker. Order API field `delivery_area_id` is unchanged.

**Tech Stack:** Laravel 12 + Pest + PostgreSQL; Next.js App Router + server actions + Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-05-delivery-areas-rewrite-design.md`

## Global Constraints
- Two levels only: a district has `parent_id = null`; a neighborhood's parent must be a district.
- Fees are whole dinars, 0 – 1,000,000.
- Effective fee for neighborhood N in district D: N's row (enabled → its fee, disabled → none) else D's enabled row fee else none.
- Order snapshot name: `"{district} - {neighborhood}"`.
- Branch settings: restaurant admin of that restaurant only (`BranchPolicy::updateDelivery`).
- Area CRUD: `platform.admin` middleware only.
- Never commit `.playwright-mcp/`.

## Review Focus
- Same neighborhood name in two districts (e.g. "حي الحسين"): must be allowed; unique only within a parent.
- Customer sends a district id as `delivery_area_id`: refused ("Please choose a neighborhood").
- Neighborhood turned off while its district is on: not offered, order refused.
- Platform admin deletes an area used by past orders: orders keep their snapshot name and fee (FK null on delete).
- Re-running the seeder: no duplicates, no changes to areas edited by admins beyond order.

---

### Task 1: Backend schema, models, seeder
**Files:** Create migration `2026_12_05_000001_rebuild_delivery_areas_tables.php`, `database/data/delivery-areas.json`; rewrite `app/Models/DeliveryArea.php`, `app/Models/BranchDeliveryArea.php`, `database/seeders/DeliveryAreaSeeder.php`; delete `app/Services/DeliveryAreaImporter.php`, `app/Console/Commands/ImportDeliveryAreas.php`, `config/delivery.php`, `database/data/delivery-areas/`.
- Migration: drop orders FK, drop `branch_delivery_areas`, `delivery_areas`; create `delivery_areas(id ulid, parent_id ulid null → cascade, name, sort_order int, timestamps, unique(parent_id,name))`, `branch_delivery_areas(id, branch_id cascade, delivery_area_id cascade, is_enabled bool, delivery_fee uint null, unique(branch_id, delivery_area_id))`; null old `orders.delivery_area_id`, re-add FK null on delete.
- `DeliveryArea`: `parent()`, `children()` (ordered by sort_order), `isDistrict(): bool`, `fullName(): string`.
- Seeder: firstOrCreate by (parent_id, name), sets sort_order by JSON position.
- Test: `DeliveryAreaSeederTest` — 19 districts, الحلة has 45 children in JSON order, running twice gives same counts.

### Task 2: Coverage service + public/branch endpoints
**Files:** Rewrite `app/Services/DeliveryCoverageService.php`, `app/Http/Controllers/DeliveryAreaController.php`; routes; middleware allow-list; `tests/Pest.php::deliverableAreaId`; rewrite `tests/Feature/DeliveryAreasTest.php`.
- `resolve(Branch, string $areaId): array{area: DeliveryArea, delivery_fee: int}` (ValidationException on `delivery_area_id`).
- `customerList(Branch): list<{id,name,neighborhoods: list<{id,name,delivery_fee}>}>` — only districts with ≥1 deliverable neighborhood.
- `settingsList(Branch): list<{id,name,setting:{is_enabled,delivery_fee}|null, neighborhoods: list<{id,name,setting}>}>`.
- `PUT /branches/{branch}/delivery-settings` body `{areas: [{delivery_area_id, is_enabled, delivery_fee|null}]}` replaces all rows in a transaction. District rows with `is_enabled=false` are not stored. Enabled rows need a fee.
- Tests: district price inherited; neighborhood own price; neighborhood off; district id refused; other restaurant's admin 403; branch manager 403; customer list hides districts with nothing.

### Task 3: Platform-admin CRUD
**Files:** Rewrite `PlatformDeliveryAreaController`; routes; `tests/Feature/PlatformDeliveryAreasTest.php`.
- index (tree), store `{name, parent_id?}` (parent must be district, appended at end), update `{name}`, destroy, move `{direction: up|down}` (swap sort_order with sibling).
- Tests: restaurant admin 403; neighborhood under neighborhood 422; duplicate name in same parent 422, same name in another district OK; delete keeps order snapshot; move swaps.

### Task 4: Frontend
**Files:** rewrite `src/api/delivery-areas/delivery-areas.ts`, `src/app/dashboard/delivery-areas/*`, `src/app/components/delivery-area-picker.tsx`; adapt checkout page/action; new `src/api/platform-admin/delivery-areas.ts`, `src/app/platform-admin/(dashboard)/delivery-areas/*`, nav link in layout.
- Verify: `npx tsc --noEmit` and `npm run lint` clean; manual check in the browser.

### Task 5: Logo, gitignore, commit
- header + layout icons → `EATRO-RED-LOGO.png`, delete old PNG; `.playwright-mcp/` in `.gitignore`; full backend test suite green; commit.
