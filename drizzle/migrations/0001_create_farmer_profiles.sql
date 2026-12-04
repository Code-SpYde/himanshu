CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  mobile_number text NOT NULL UNIQUE,
  state text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT '',
  block_or_tehsil text,
  village text,
  primary_mandi text,
  land_size_acres numeric(10, 2) NOT NULL DEFAULT 0 CHECK (land_size_acres >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE INDEX profiles_state_idx ON public.profiles (state);
CREATE INDEX profiles_district_idx ON public.profiles (district);

CREATE POLICY "Farmers can read their own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING ((select auth.uid()) = id);

CREATE POLICY "Farmers can update their own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

CREATE OR REPLACE FUNCTION public.handle_new_farmer_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    full_name,
    mobile_number,
    state,
    district,
    block_or_tehsil,
    village,
    primary_mandi,
    land_size_acres
  ) VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.phone, NEW.raw_user_meta_data ->> 'mobile_number', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'state', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'district', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'block_or_tehsil', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'village', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'primary_mandi', ''),
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'land_size_acres', '')::numeric, 0)
  );
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_farmer_profile() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created_create_farmer_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_farmer_profile();