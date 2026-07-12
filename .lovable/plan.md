## Goal

Turn every G2Bulk-imported game into a fully editable "variable product" the admin controls end-to-end — name, image, short + long description, SEO, and **per-package selling price** — while the package list itself (PC / Console / 60 VP / 1000 VP, etc.) and the USD cost stay locked & auto-synced from G2Bulk.

## What the admin will see (Edit Product page)

When a product has `topup_provider = g2bulk`, a new **"Top-Up Packages & Pricing"** card appears with one row per package fetched live from G2Bulk:

```text
Package          USD (G2Bulk)   Base BDT (cost)   Your Selling Price ৳   Active
─────────────────────────────────────────────────────────────────────────────
PC               $42.697        ৳5,209            [  5,500  ]            [x]
Console          $48.807        ৳5,954            [  6,200  ]            [x]
60 VP            $0.99          ৳121              [   180   ]            [x]
1000 VP          $9.99          ৳1,219            [  1,300  ]            [x]
...
[ Sync from G2Bulk ]   (re-fetch the list — adds new packages, never overwrites your selling prices)
```

- **Package name + USD**: locked, read-only, "Just for me to see" — matches the green-circled fields in your screenshot.
- **Base BDT**: cost the platform would pay G2Bulk (USD × 122 + markup). Read-only — your reference.
- **Your Selling Price**: the sky-blue box from your screenshot — the price the customer actually pays and the cart shows.
- **Active**: hide a package from the storefront without deleting.

Other new editable fields on the product form:
- **Short description** (one-liner shown under the title)
- **Long description** (already exists as `description` — kept, rich text)
- **Image URL** (already exists — kept, with paste/replace)
- **SEO title / slug / meta** (already exist — kept)
- Top-up products will now default to `type = "variable"` so they show up in the variable-product flow throughout the admin.

## What the customer sees (Product page)

- Packages render using your **Selling Price**, not the G2Bulk cost. USD is no longer shown to customers.
- Only `is_active` packages appear.
- Short description renders under the title; long description in the Description tab.

## Backend behaviour

- `createTopupOrder` server fn:
  - looks up the matching `product_topup_packages` row for `(product_id, catalogue_name)`,
  - charges the customer's wallet the **selling price** (not the base cost),
  - still submits to G2Bulk with the original catalogue name → your profit = selling − cost.
  - if no override row exists, falls back to today's auto-calculated price (safe default).
- A "Sync from G2Bulk" button (and an internal helper) upserts package rows by `(product_id, catalogue_name)`:
  - inserts new packages G2Bulk added,
  - refreshes `amount_usd` and `base_price_bdt`,
  - **never overwrites `custom_price_bdt`** you've set.

## Technical section

### Migration

```sql
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS short_description text;

CREATE TABLE IF NOT EXISTS public.product_topup_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  catalogue_name text NOT NULL,           -- locked, from G2Bulk
  amount_usd numeric(10,3) NOT NULL,      -- locked, from G2Bulk
  base_price_bdt integer NOT NULL,        -- auto: USD*122 + markup
  custom_price_bdt integer,               -- admin override (customer pays this)
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, catalogue_name)
);

GRANT SELECT ON public.product_topup_packages TO anon;            -- public storefront read
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_topup_packages TO authenticated;
GRANT ALL ON public.product_topup_packages TO service_role;

ALTER TABLE public.product_topup_packages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read active packages"
  ON public.product_topup_packages FOR SELECT
  USING (is_active = true);
CREATE POLICY "Admins manage packages"
  ON public.product_topup_packages FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'owner'))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'owner'));

CREATE TRIGGER trg_pkg_updated_at
  BEFORE UPDATE ON public.product_topup_packages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
```

### Files touched

- `src/lib/g2bulk.functions.ts`
  - new `syncTopupPackages({ product_id })` (admin): fetch catalogue, upsert rows, keep `custom_price_bdt`.
  - new `saveTopupPackages({ product_id, rows })` (admin): bulk update `custom_price_bdt` / `is_active` / `sort_order`.
  - `createTopupOrder`: read the package row, charge `custom_price_bdt ?? base_price_bdt`.
  - `bulkImportG2Games`: after creating a product, also auto-sync its packages once and set `type='variable'`.
  - `getTopupCatalogueByCode`: also return active packages with selling price when `product_id` provided.

- `src/components/admin/product-form.tsx`
  - new `Short description` field.
  - new "Top-Up Packages & Pricing" card (only when provider = g2bulk): load rows from DB, editable selling price + active toggle, "Sync from G2Bulk" button.
  - default `type='variable'` when a top-up provider is bound.

- `src/routes/product.$slug.tsx`
  - load packages from `product_topup_packages` (active only) instead of live G2Bulk; fall back to live fetch only when none exist yet.
  - show selling price; render `short_description` under the title.

- `src/routes/dreck-admin.import-g2bulk.tsx` — no UI change; sync runs server-side per import.

No changes to theme, category strip, header, or any other locked design element.
