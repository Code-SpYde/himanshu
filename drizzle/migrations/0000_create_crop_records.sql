CREATE TABLE public.crop_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id uuid NOT NULL,
  crop_name text NOT NULL,
  variety text,
  season text NOT NULL CHECK (season IN ('Kharif', 'Rabi', 'Zaid')),
  sowing_date date,
  harvest_date date,
  quantity_quintals numeric(12, 2) NOT NULL CHECK (quantity_quintals > 0),
  quality_grade text NOT NULL DEFAULT 'Ungraded' CHECK (quality_grade IN ('Grade A (Premium)', 'Grade B (Standard)', 'Grade C (Fair)', 'Ungraded')),
  storage_status text NOT NULL DEFAULT 'On Farm' CHECK (storage_status IN ('On Farm', 'Government Warehouse', 'Cold Storage', 'Listed for Sale')),
  expected_price_per_quintal numeric(12, 2),
  custom_attributes jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(custom_attributes) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.crop_records TO authenticated;
GRANT ALL ON public.crop_records TO service_role;

ALTER TABLE public.crop_records ENABLE ROW LEVEL SECURITY;

CREATE INDEX crop_records_farmer_created_idx ON public.crop_records (farmer_id, created_at DESC);

CREATE POLICY "Farmers can read their own crop records"
  ON public.crop_records FOR SELECT TO authenticated
  USING ((select auth.uid()) = farmer_id);

CREATE POLICY "Farmers can add their own crop records"
  ON public.crop_records FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = farmer_id);

CREATE POLICY "Farmers can update their own crop records"
  ON public.crop_records FOR UPDATE TO authenticated
  USING ((select auth.uid()) = farmer_id)
  WITH CHECK ((select auth.uid()) = farmer_id);

CREATE POLICY "Farmers can delete their own crop records"
  ON public.crop_records FOR DELETE TO authenticated
  USING ((select auth.uid()) = farmer_id);