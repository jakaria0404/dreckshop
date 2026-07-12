ALTER TABLE public.products ADD COLUMN IF NOT EXISTS topup_provider TEXT NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS topup_game_code TEXT NULL;
CREATE INDEX IF NOT EXISTS products_topup_game_code_idx ON public.products(topup_game_code);