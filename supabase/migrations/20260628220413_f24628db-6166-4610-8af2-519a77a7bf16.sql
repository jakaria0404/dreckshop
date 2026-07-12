
CREATE TABLE public.site_pages (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content_html TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_pages TO anon, authenticated;
GRANT ALL ON public.site_pages TO service_role;
ALTER TABLE public.site_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read site pages" ON public.site_pages FOR SELECT USING (true);
CREATE POLICY "Admins manage site pages" ON public.site_pages FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin')) WITH CHECK (private.has_role(auth.uid(), 'admin'));

INSERT INTO public.site_pages (slug, title, content_html) VALUES
  ('about', 'About Us', '<p>About Dreck Shop — edit from admin dashboard.</p>'),
  ('refund', 'Refund Policy', '<p>Refund policy — edit from admin dashboard.</p>'),
  ('privacy', 'Privacy Policy', '<p>Privacy policy — edit from admin dashboard.</p>'),
  ('terms', 'Terms & Conditions', '<p>Terms — edit from admin dashboard.</p>');

CREATE TABLE public.faq_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.faq_categories TO anon, authenticated;
GRANT ALL ON public.faq_categories TO service_role;
ALTER TABLE public.faq_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read faq categories" ON public.faq_categories FOR SELECT USING (true);
CREATE POLICY "Admins manage faq categories" ON public.faq_categories FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin')) WITH CHECK (private.has_role(auth.uid(), 'admin'));

CREATE TABLE public.faq_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.faq_categories(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer_html TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.faq_items TO anon, authenticated;
GRANT ALL ON public.faq_items TO service_role;
ALTER TABLE public.faq_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read faq items" ON public.faq_items FOR SELECT USING (true);
CREATE POLICY "Admins manage faq items" ON public.faq_items FOR ALL TO authenticated
  USING (private.has_role(auth.uid(), 'admin')) WITH CHECK (private.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_faq_items_category ON public.faq_items(category_id, sort_order);
