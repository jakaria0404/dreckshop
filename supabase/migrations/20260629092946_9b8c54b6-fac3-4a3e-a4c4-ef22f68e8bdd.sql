ALTER TABLE public.products ADD COLUMN IF NOT EXISTS short_description text;

CREATE TABLE IF NOT EXISTS public.product_topup_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  catalogue_name text NOT NULL,
  amount_usd numeric(10,3) NOT NULL,
  base_price_bdt integer NOT NULL,
  custom_price_bdt integer,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, catalogue_name)
);

GRANT SELECT ON public.product_topup_packages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_topup_packages TO authenticated;
GRANT ALL ON public.product_topup_packages TO service_role;

ALTER TABLE public.product_topup_packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read active topup packages"
  ON public.product_topup_packages FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins manage topup packages"
  ON public.product_topup_packages FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::public.app_role) OR private.has_role(auth.uid(), 'owner'::public.app_role))
  WITH CHECK (private.has_role(auth.uid(), 'admin'::public.app_role) OR private.has_role(auth.uid(), 'owner'::public.app_role));

CREATE TRIGGER trg_product_topup_packages_updated_at
  BEFORE UPDATE ON public.product_topup_packages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_product_topup_packages_product ON public.product_topup_packages(product_id, sort_order);
