
-- Grant Data API access to every public table. Row-Level Security policies
-- already exist on each table and enforce per-row access; without these
-- table-level GRANTs the API returns "permission denied" and nothing is
-- visible from the browser at all.

-- Public-read tables (storefront content)
GRANT SELECT ON public.products              TO anon, authenticated;
GRANT SELECT ON public.categories            TO anon, authenticated;
GRANT SELECT ON public.banners               TO anon, authenticated;
GRANT SELECT ON public.faq_categories        TO anon, authenticated;
GRANT SELECT ON public.faq_items             TO anon, authenticated;
GRANT SELECT ON public.reviews               TO anon, authenticated;
GRANT SELECT ON public.site_pages            TO anon, authenticated;
GRANT SELECT ON public.site_settings         TO anon, authenticated;
GRANT SELECT ON public.product_options       TO anon, authenticated;
GRANT SELECT ON public.product_seo           TO anon, authenticated;
GRANT SELECT ON public.product_variations    TO anon, authenticated;
GRANT SELECT ON public.product_topup_packages TO anon, authenticated;
GRANT SELECT ON public.coupons               TO anon, authenticated;

-- Admin writes go through authenticated role (RLS gates by has_role)
GRANT INSERT, UPDATE, DELETE ON public.products              TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories            TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.banners               TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.faq_categories        TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.faq_items             TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.reviews               TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_pages            TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings         TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_options       TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_seo           TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_variations    TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_topup_packages TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.coupons               TO authenticated;

-- User-owned tables (auth.uid() scoped policies)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders                 TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_items            TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_notes            TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_status_history   TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bbix_orders            TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_topup_orders      TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.smm_orders             TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles               TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_addresses         TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wallet_transactions    TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications          TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.license_keys           TO authenticated;
GRANT SELECT                          ON public.user_roles            TO authenticated;
GRANT SELECT                          ON public.activity_logs         TO authenticated;
GRANT SELECT                          ON public.api_integrations      TO authenticated;

-- service_role gets full access on every public table (server functions / admin client)
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT table_name FROM information_schema.tables
            WHERE table_schema='public' AND table_type='BASE TABLE'
  LOOP
    EXECUTE format('GRANT ALL ON public.%I TO service_role', r.table_name);
  END LOOP;
END $$;
