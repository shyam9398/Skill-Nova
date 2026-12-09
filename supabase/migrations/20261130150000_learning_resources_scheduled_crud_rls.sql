-- ==============================================================================
-- SKILLNOVA LEARNING RESOURCES: SCHEDULED PUBLISHING, CRUD & RLS ENHANCEMENT
-- ==============================================================================

-- 1. Relax release_status check constraint on topics table
ALTER TABLE public.topics DROP CONSTRAINT IF EXISTS topics_release_status_check;
ALTER TABLE public.topics ADD CONSTRAINT topics_release_status_check
  CHECK (release_status IN ('draft', 'held', 'hold', 'scheduled', 'pending', 'released', 'published', 'active', 'archived'));

-- Ensure topics columns exist
ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS release_mode TEXT DEFAULT 'immediate';
ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 2. Flashcards metadata & scheduling columns
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES public.modules(id) ON DELETE CASCADE;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS release_status TEXT DEFAULT 'released';
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS scheduled_release_at TIMESTAMPTZ;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE public.flashcards ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 3. Interview questions metadata & scheduling columns
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES public.modules(id) ON DELETE CASCADE;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS doc_url TEXT;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS release_status TEXT DEFAULT 'released';
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS scheduled_release_at TIMESTAMPTZ;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE public.interview_questions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 4. Presentations metadata & scheduling columns
ALTER TABLE public.presentations ADD COLUMN IF NOT EXISTS release_status TEXT DEFAULT 'released';
ALTER TABLE public.presentations ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true;
ALTER TABLE public.presentations ADD COLUMN IF NOT EXISTS scheduled_release_at TIMESTAMPTZ;
ALTER TABLE public.presentations ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ;
ALTER TABLE public.presentations ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE public.presentations ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 5. Realtime replica identity for full payloads on updates/deletes
ALTER TABLE public.topics REPLICA IDENTITY FULL;
ALTER TABLE public.flashcards REPLICA IDENTITY FULL;
ALTER TABLE public.interview_questions REPLICA IDENTITY FULL;
ALTER TABLE public.presentations REPLICA IDENTITY FULL;
ALTER TABLE public.presentation_slide_allocations REPLICA IDENTITY FULL;

-- 6. Robust Row Level Security (RLS) Policies
-- TOPICS
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manage topics" ON public.topics;
DROP POLICY IF EXISTS "Staff insert topics" ON public.topics;
DROP POLICY IF EXISTS "Staff update topics" ON public.topics;
DROP POLICY IF EXISTS "Staff delete topics" ON public.topics;
CREATE POLICY "Staff manage topics" ON public.topics
  FOR ALL TO authenticated
  USING (public.is_sub_admin_or_admin(auth.uid()))
  WITH CHECK (public.is_sub_admin_or_admin(auth.uid()));

DROP POLICY IF EXISTS "Read released topics or Staff" ON public.topics;
CREATE POLICY "Read released topics or Staff" ON public.topics
  FOR SELECT TO authenticated, anon
  USING (
    public.is_sub_admin_or_admin(auth.uid()) OR
    (
      is_published = true AND
      release_status IN ('released', 'published', 'active') AND
      (scheduled_release_at IS NULL OR scheduled_release_at <= NOW())
    ) OR
    release_status IN ('held', 'hold')
  );

-- FLASHCARDS
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manage flashcards" ON public.flashcards;
CREATE POLICY "Staff manage flashcards" ON public.flashcards
  FOR ALL TO authenticated
  USING (public.is_sub_admin_or_admin(auth.uid()))
  WITH CHECK (public.is_sub_admin_or_admin(auth.uid()));

DROP POLICY IF EXISTS "Read published flashcards" ON public.flashcards;
CREATE POLICY "Read published flashcards" ON public.flashcards
  FOR SELECT TO authenticated, anon
  USING (
    public.is_sub_admin_or_admin(auth.uid()) OR
    (
      is_published = true AND
      release_status IN ('released', 'published', 'active') AND
      (scheduled_release_at IS NULL OR scheduled_release_at <= NOW())
    ) OR
    release_status IN ('held', 'hold')
  );

-- INTERVIEW QUESTIONS
ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manage interview questions" ON public.interview_questions;
CREATE POLICY "Staff manage interview questions" ON public.interview_questions
  FOR ALL TO authenticated
  USING (public.is_sub_admin_or_admin(auth.uid()))
  WITH CHECK (public.is_sub_admin_or_admin(auth.uid()));

DROP POLICY IF EXISTS "Read published interview questions" ON public.interview_questions;
CREATE POLICY "Read published interview questions" ON public.interview_questions
  FOR SELECT TO authenticated, anon
  USING (
    public.is_sub_admin_or_admin(auth.uid()) OR
    (
      is_published = true AND
      release_status IN ('released', 'published', 'active') AND
      (scheduled_release_at IS NULL OR scheduled_release_at <= NOW())
    ) OR
    release_status IN ('held', 'hold')
  );

-- PRESENTATIONS
ALTER TABLE public.presentations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manage presentations" ON public.presentations;
DROP POLICY IF EXISTS "Staff insert presentations" ON public.presentations;
DROP POLICY IF EXISTS "Staff update presentations" ON public.presentations;
DROP POLICY IF EXISTS "Staff delete presentations" ON public.presentations;
CREATE POLICY "Staff manage presentations" ON public.presentations
  FOR ALL TO authenticated
  USING (public.is_sub_admin_or_admin(auth.uid()))
  WITH CHECK (public.is_sub_admin_or_admin(auth.uid()));

DROP POLICY IF EXISTS "Read released presentations or Staff" ON public.presentations;
DROP POLICY IF EXISTS "Read presentations or Staff" ON public.presentations;
CREATE POLICY "Read released presentations or Staff" ON public.presentations
  FOR SELECT TO authenticated, anon
  USING (
    public.is_sub_admin_or_admin(auth.uid()) OR
    (
      is_published = true AND
      release_status IN ('released', 'published', 'active') AND
      (scheduled_release_at IS NULL OR scheduled_release_at <= NOW())
    ) OR
    release_status IN ('held', 'hold')
  );

-- 7. REFINED AUTOMATED SCHEDULED PUBLISHING FUNCTION
CREATE OR REPLACE FUNCTION public.process_scheduled_releases()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_count INT := 0;
  v_step INT := 0;
BEGIN
  -- 1. Promote scheduled Quizzes
  UPDATE public.quizzes
  SET status = 'active', updated_at = v_now
  WHERE status = 'upcoming'
    AND start_time <= v_now
    AND end_time >= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  UPDATE public.quizzes
  SET status = 'closed', updated_at = v_now
  WHERE status IN ('upcoming', 'active')
    AND end_time < v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 2. Promote scheduled Topics (Videos, PPTs, Notes, Docs)
  UPDATE public.topics
  SET release_status = 'published',
      is_published = true,
      published_at = COALESCE(published_at, v_now),
      released_at = COALESCE(released_at, v_now),
      updated_at = v_now
  WHERE release_status IN ('scheduled', 'pending', 'held')
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 3. Promote scheduled Presentations
  UPDATE public.presentations
  SET release_status = 'published',
      is_published = true,
      published_at = COALESCE(published_at, v_now),
      released_at = COALESCE(released_at, v_now),
      updated_at = v_now
  WHERE release_status IN ('scheduled', 'pending', 'held')
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 4. Promote scheduled Slide Allocations
  UPDATE public.presentation_slide_allocations
  SET release_status = 'released',
      released_at = COALESCE(released_at, v_now)
  WHERE release_status IN ('scheduled', 'pending', 'held')
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 5. Promote scheduled Flashcards
  UPDATE public.flashcards
  SET release_status = 'published',
      is_published = true,
      published_at = COALESCE(published_at, v_now),
      released_at = COALESCE(released_at, v_now),
      updated_at = v_now
  WHERE release_status IN ('scheduled', 'pending', 'held')
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 6. Promote scheduled Interview Questions
  UPDATE public.interview_questions
  SET release_status = 'published',
      is_published = true,
      published_at = COALESCE(published_at, v_now),
      released_at = COALESCE(released_at, v_now),
      updated_at = v_now
  WHERE release_status IN ('scheduled', 'pending', 'held')
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 7. Promote scheduled Saturday Special
  UPDATE public.saturday_special
  SET release_status = 'released', is_published = true, updated_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  UPDATE public.saturday_special_resources
  SET release_status = 'released', is_published = true, updated_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_scheduled_releases() TO authenticated, anon;

-- Ensure cron job is scheduled every minute
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'skillnova_scheduled_releases') THEN
      PERFORM cron.unschedule('skillnova_scheduled_releases');
    END IF;
    PERFORM cron.schedule(
      'skillnova_scheduled_releases',
      '* * * * *',
      'SELECT public.process_scheduled_releases();'
    );
  END IF;
END $$;
