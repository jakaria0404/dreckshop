
CREATE TABLE public.bbix_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Config
  server_id integer,
  speed integer NOT NULL DEFAULT 100,
  duration_days integer NOT NULL DEFAULT 30,
  username text NOT NULL,
  password text NOT NULL,
  tag text,
  -- Pricing
  cost numeric(10,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'BDT',
  -- Status: pending_payment | paid | delivered | failed | cancelled
  status text NOT NULL DEFAULT 'pending_payment',
  -- Payment
  payment_ref text,
  payment_url text,
  paid_at timestamptz,
  -- Proxy result (filled after payment + generate)
  proxy_id integer,
  proxy_ip text,
  proxy_port integer,
  proxy_protocol text,
  proxy_expires_at timestamptz,
  proxy_server_name text,
  delivered_at timestamptz,
  -- Error tracking
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.bbix_orders TO authenticated;
GRANT ALL ON public.bbix_orders TO service_role;

ALTER TABLE public.bbix_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own bbix orders"
  ON public.bbix_orders FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR private.has_role(auth.uid(),'admin'::public.app_role) OR private.has_role(auth.uid(),'owner'::public.app_role));

CREATE POLICY "Users can create their own bbix orders"
  ON public.bbix_orders FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owners/admins update bbix orders"
  ON public.bbix_orders FOR UPDATE TO authenticated
  USING (private.has_role(auth.uid(),'admin'::public.app_role) OR private.has_role(auth.uid(),'owner'::public.app_role));

CREATE TRIGGER bbix_orders_set_updated
  BEFORE UPDATE ON public.bbix_orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_bbix_orders_user ON public.bbix_orders(user_id, created_at DESC);
CREATE INDEX idx_bbix_orders_status ON public.bbix_orders(status);
