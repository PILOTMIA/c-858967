CREATE TABLE public.journal_compounding_plans (
 owner_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 plan jsonb NOT NULL CHECK (jsonb_typeof(plan) = 'object' AND octet_length(plan::text) <= 100000),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.journal_compounding_plans TO authenticated;
GRANT ALL ON public.journal_compounding_plans TO service_role;
ALTER TABLE public.journal_compounding_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads compounding plan" ON public.journal_compounding_plans FOR SELECT TO authenticated USING ((select auth.uid()) = owner_id);
CREATE POLICY "Owner creates compounding plan" ON public.journal_compounding_plans FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = owner_id);
CREATE POLICY "Owner updates compounding plan" ON public.journal_compounding_plans FOR UPDATE TO authenticated USING ((select auth.uid()) = owner_id) WITH CHECK ((select auth.uid()) = owner_id);
CREATE POLICY "Owner deletes compounding plan" ON public.journal_compounding_plans FOR DELETE TO authenticated USING ((select auth.uid()) = owner_id);