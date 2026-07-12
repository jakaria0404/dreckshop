
CREATE TABLE public.game_topup_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_code text NOT NULL,
  game_name text,
  catalogue_name text NOT NULL,
  player_id text NOT NULL,
  server_id text,
  charname text,
  player_name text,
  provider_order_id bigint,
  cost numeric NOT NULL,
  currency text NOT NULL DEFAULT 'BDT',
  status text NOT NULL DEFAULT 'pending',
  last_error text,
  remark text,
  delivery_items jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_topup_orders TO authenticated;
GRANT ALL ON public.game_topup_orders TO service_role;

ALTER TABLE public.game_topup_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own topup orders" ON public.game_topup_orders
  FOR SELECT TO authenticated USING (auth.uid() = user_id OR private.has_role(auth.uid(),'admin'::public.app_role) OR private.has_role(auth.uid(),'owner'::public.app_role));

CREATE POLICY "Users create own topup orders" ON public.game_topup_orders
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins update topup orders" ON public.game_topup_orders
  FOR UPDATE TO authenticated USING (private.has_role(auth.uid(),'admin'::public.app_role) OR private.has_role(auth.uid(),'owner'::public.app_role));

CREATE TRIGGER update_game_topup_orders_updated_at
  BEFORE UPDATE ON public.game_topup_orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
