ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS fulfillment_type text NOT NULL DEFAULT 'manual'
    CHECK (fulfillment_type IN ('license_key','bbix_proxy','game_topup','manual','physical'));

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS billing_first_name text,
  ADD COLUMN IF NOT EXISTS billing_last_name  text,
  ADD COLUMN IF NOT EXISTS billing_country    text,
  ADD COLUMN IF NOT EXISTS billing_city       text,
  ADD COLUMN IF NOT EXISTS order_notes        text;