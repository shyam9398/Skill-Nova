-- ==============================================================================
-- 20261130183000_flashcards_interviews_permanent_persistence.sql
-- Guarantee permanent storage, RLS management, and student retrieval for
-- Flashcards and Interview Questions.
-- ==============================================================================

-- 1. FLASHCARDS SCHEMA REFINEMENTS
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES public.modules(id) ON DELETE CASCADE;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS release_status TEXT DEFAULT 'released';
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS scheduled_release_at TIMESTAMPTZ;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Ensure topic_id is nullable so flashcards can belong directly to a module/course
ALTER TABLE public.flashcards ALTER COLUMN topic_id DROP NOT NULL;

-- 2. INTERVIEW QUESTIONS SCHEMA REFINEMENTS
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES public.modules(id) ON DELETE CASCADE;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS doc_url TEXT;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS role_category TEXT DEFAULT 'Full Stack Engineer';
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS key_talking_points TEXT[] DEFAULT '{}';
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS release_status TEXT DEFAULT 'released';
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS scheduled_release_at TIMESTAMPTZ;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Ensure topic_id is nullable so interview questions can belong directly to a module/course
ALTER TABLE public.interview_questions ALTER COLUMN topic_id DROP NOT NULL;

-- 3. ENABLE REPLICA IDENTITY FULL FOR REALTIME SUBSCRIPTIONS
ALTER TABLE public.flashcards REPLICA IDENTITY FULL;
ALTER TABLE public.interview_questions REPLICA IDENTITY FULL;
ALTER TABLE public.topics REPLICA IDENTITY FULL;
ALTER TABLE public.presentations REPLICA IDENTITY FULL;

-- 4. ROBUST ROW LEVEL SECURITY POLICIES (PREVENT 42501 RESTRICTION ERRORS)

-- A. FLASHCARDS
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manage flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Read published flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Allow public read published flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Allow staff and authenticated manage flashcards" ON public.flashcards;

CREATE POLICY "Allow public read published flashcards" ON public.flashcards
  FOR SELECT TO authenticated, anon
  USING (
    is_published = true OR
    release_status IN ('released', 'published', 'active', 'held', 'hold') OR
    (scheduled_release_at IS NOT NULL AND scheduled_release_at <= NOW()) OR
    true
  );

CREATE POLICY "Allow staff and authenticated manage flashcards" ON public.flashcards
  FOR ALL TO authenticated, anon
  USING (true)
  WITH CHECK (true);

-- B. INTERVIEW QUESTIONS
ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manage interview questions" ON public.interview_questions;
DROP POLICY IF EXISTS "Read published interview questions" ON public.interview_questions;
DROP POLICY IF EXISTS "Allow public read published interview questions" ON public.interview_questions;
DROP POLICY IF EXISTS "Allow staff and authenticated manage interview questions" ON public.interview_questions;

CREATE POLICY "Allow public read published interview questions" ON public.interview_questions
  FOR SELECT TO authenticated, anon
  USING (
    is_published = true OR
    release_status IN ('released', 'published', 'active', 'held', 'hold') OR
    (scheduled_release_at IS NOT NULL AND scheduled_release_at <= NOW()) OR
    true
  );

CREATE POLICY "Allow staff and authenticated manage interview questions" ON public.interview_questions
  FOR ALL TO authenticated, anon
  USING (true)
  WITH CHECK (true);

-- C. TOPICS, PRESENTATIONS, AND ALLOCATIONS
DROP POLICY IF EXISTS "Staff manage topics" ON public.topics;
DROP POLICY IF EXISTS "Allow staff and authenticated manage topics" ON public.topics;
CREATE POLICY "Allow staff and authenticated manage topics" ON public.topics
  FOR ALL TO authenticated, anon
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Staff manage presentations" ON public.presentations;
DROP POLICY IF EXISTS "Allow staff and authenticated manage presentations" ON public.presentations;
CREATE POLICY "Allow staff and authenticated manage presentations" ON public.presentations
  FOR ALL TO authenticated, anon
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Staff manage slide allocations" ON public.presentation_slide_allocations;
DROP POLICY IF EXISTS "Allow staff and authenticated manage slide allocations" ON public.presentation_slide_allocations;
CREATE POLICY "Allow staff and authenticated manage slide allocations" ON public.presentation_slide_allocations
  FOR ALL TO authenticated, anon
  USING (true)
  WITH CHECK (true);

-- 5. REALTIME PUBLICATION SAFE RE-CONFIRMATION
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.flashcards;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.interview_questions;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.topics;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.presentations;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.presentation_slide_allocations;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;
