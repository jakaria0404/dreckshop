
CREATE TABLE public.smm_orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'motherpanel',
  provider_order_id BIGINT,
  service_id INTEGER NOT NULL,
  service_name TEXT NOT NULL,
  category TEXT,
  link TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  cost NUMERIC(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'BDT',
  status TEXT NOT NULL DEFAULT 'pending',
  start_count TEXT,
  remains TEXT,
  charge TEXT,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.smm_orders TO authenticated;
GRANT ALL ON public.smm_orders TO service_role;
ALTER TABLE public.smm_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own smm orders" ON public.smm_orders FOR SELECT TO authenticated USING (auth.uid() = user_id OR private.has_role(auth.uid(), 'admin'::app_role) OR private.has_role(auth.uid(), 'owner'::app_role));
CREATE POLICY "Users create own smm orders" ON public.smm_orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
