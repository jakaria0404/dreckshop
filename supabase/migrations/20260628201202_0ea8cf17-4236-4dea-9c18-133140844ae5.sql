
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS text LANGUAGE sql VOLATILE SET search_path = public AS $$
  SELECT 'DS' || to_char(now(),'YYYYMMDD') || lpad((floor(random()*100000))::text, 5, '0');
$$;
