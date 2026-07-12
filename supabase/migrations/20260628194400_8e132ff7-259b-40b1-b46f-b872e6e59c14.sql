
-- Constant owner email
CREATE OR REPLACE FUNCTION private.owner_email()
RETURNS TEXT LANGUAGE SQL IMMUTABLE AS $$ SELECT 'jbvai890@gmail.com'::text $$;

-- Auto-grant owner role on signup if email matches
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;

  IF lower(NEW.email) = private.owner_email() THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'owner'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Backfill: if the owner email already exists in auth.users, grant the role now
DO $$
DECLARE uid uuid;
BEGIN
  SELECT id INTO uid FROM auth.users WHERE lower(email) = (SELECT private.owner_email()) LIMIT 1;
  IF uid IS NOT NULL THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (uid, 'owner'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END $$;

-- Block anyone from inserting/deleting an 'owner' role row via DML
CREATE OR REPLACE FUNCTION private.protect_owner_role()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.role = 'owner'::public.app_role THEN
    -- Only allow if the row is for the owner email (verified via auth.users)
    IF NOT EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = NEW.user_id AND lower(u.email) = (SELECT private.owner_email())
    ) THEN
      RAISE EXCEPTION 'Owner role can only be assigned to the owner email';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' AND OLD.role = 'owner'::public.app_role THEN
    RAISE EXCEPTION 'Owner role cannot be removed';
  END IF;
  IF TG_OP = 'UPDATE' AND (OLD.role = 'owner'::public.app_role OR NEW.role = 'owner'::public.app_role) THEN
    RAISE EXCEPTION 'Owner role cannot be modified';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$;

DROP TRIGGER IF EXISTS trg_protect_owner_role ON public.user_roles;
CREATE TRIGGER trg_protect_owner_role
BEFORE INSERT OR UPDATE OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION private.protect_owner_role();

-- Owner-only function to grant admin role by email
CREATE OR REPLACE FUNCTION public.owner_grant_admin(_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE target_id uuid;
BEGIN
  IF NOT private.has_role(auth.uid(), 'owner'::public.app_role) THEN
    RAISE EXCEPTION 'Only the owner can grant admin';
  END IF;
  SELECT id INTO target_id FROM auth.users WHERE lower(email) = lower(_email) LIMIT 1;
  IF target_id IS NULL THEN
    RAISE EXCEPTION 'No user found with email %', _email;
  END IF;
  INSERT INTO public.user_roles(user_id, role) VALUES (target_id, 'admin'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION public.owner_grant_admin(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.owner_grant_admin(TEXT) TO authenticated;

-- Owner-only function to revoke admin role
CREATE OR REPLACE FUNCTION public.owner_revoke_admin(_user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT private.has_role(auth.uid(), 'owner'::public.app_role) THEN
    RAISE EXCEPTION 'Only the owner can revoke admin';
  END IF;
  DELETE FROM public.user_roles WHERE user_id = _user_id AND role = 'admin'::public.app_role;
  RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION public.owner_revoke_admin(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.owner_revoke_admin(UUID) TO authenticated;

-- Function to list admins (visible to owner + admins)
CREATE OR REPLACE FUNCTION public.list_staff()
RETURNS TABLE(user_id UUID, email TEXT, full_name TEXT, role public.app_role, created_at TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (private.has_role(auth.uid(), 'owner'::public.app_role) OR private.has_role(auth.uid(), 'admin'::public.app_role)) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  RETURN QUERY
  SELECT ur.user_id, p.email, p.full_name, ur.role, ur.created_at
  FROM public.user_roles ur
  JOIN public.profiles p ON p.id = ur.user_id
  WHERE ur.role IN ('owner'::public.app_role, 'admin'::public.app_role)
  ORDER BY ur.role DESC, ur.created_at ASC;
END $$;
REVOKE ALL ON FUNCTION public.list_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_staff() TO authenticated;
