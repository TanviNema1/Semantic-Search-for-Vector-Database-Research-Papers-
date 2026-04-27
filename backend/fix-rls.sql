-- Run this in Supabase SQL Editor:
-- Dashboard → SQL Editor → New Query → Paste & Run

-- Disable RLS on all app tables (simplest approach for a project DB)
ALTER TABLE public.papers            DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.authors           DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories        DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.venue             DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.paper_authors     DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.paper_categories  DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.citations         DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.paper_versions    DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.embedding_models  DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.embeddings_drift  DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_history    DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.query_performance DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_saved_papers DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_feedback   DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_users         DISABLE ROW LEVEL SECURITY;

-- Grant anon read access
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT INSERT, UPDATE, DELETE ON public.search_history    TO anon;
GRANT INSERT, UPDATE, DELETE ON public.user_saved_papers TO anon;
GRANT INSERT, UPDATE, DELETE ON public.search_feedback   TO anon;
GRANT INSERT, UPDATE, DELETE ON public.query_performance TO anon;
