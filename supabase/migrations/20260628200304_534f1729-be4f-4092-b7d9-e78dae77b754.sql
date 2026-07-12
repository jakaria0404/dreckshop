CREATE OR REPLACE FUNCTION private.protect_owner_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, private
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.role = 'owner'::public.app_role THEN
    IF NOT EXISTS (
      SELECT 1
      FROM auth.users u
      WHERE u.id = NEW.user_id
        AND lower(u.email) = private.owner_email()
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
END;
$$;

REVOKE ALL ON FUNCTION private.protect_owner_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.protect_owner_role() TO service_role;