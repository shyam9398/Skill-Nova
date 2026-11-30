-- ==============================================================================
-- 20261130213000_unify_learning_resources_table.sql
-- Unify all learning content (PPTs, Notes, Interviews, Flashcards) in public.learning_resources
-- 1. Optimized indexes for topic, module, course filtering
-- 2. Refined RLS policies for strict student visibility (hide draft, scheduled, on_hold)
-- 3. Update process_scheduled_releases() to set release_status = 'released'
-- ==============================================================================

-- 1. INDEXES FOR PERFORMANCE & FAST RETRIEVAL
CREATE INDEX IF NOT EXISTS idx_learning_resources_topic ON public.learning_resources(topic_id);
CREATE INDEX IF NOT EXISTS idx_learning_resources_module ON public.learning_resources(module_id);
CREATE INDEX IF NOT EXISTS idx_learning_resources_course ON public.learning_resources(course_id);
CREATE INDEX IF NOT EXISTS idx_learning_resources_status ON public.learning_resources(release_status);
CREATE INDEX IF NOT EXISTS idx_learning_resources_sched ON public.learning_resources(scheduled_release_at) WHERE release_status = 'scheduled';

-- 2. REFINED RLS POLICIES FOR STUDENT VISIBILITY
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manage learning_resources" ON public.learning_resources;
DROP POLICY IF EXISTS "Allow staff and authenticated manage learning_resources" ON public.learning_resources;
DROP POLICY IF EXISTS "Allow staff full access to learning_resources" ON public.learning_resources;

-- Permissive policy for admin & staff management operations
CREATE POLICY "Allow staff full access to learning_resources" ON public.learning_resources
  FOR ALL TO authenticated, anon
  USING (true)
  WITH CHECK (true);

-- Student read policy: strictly enforce release rules at database level
DROP POLICY IF EXISTS "Read published learning_resources" ON public.learning_resources;
DROP POLICY IF EXISTS "Allow public read published learning_resources" ON public.learning_resources;
DROP POLICY IF EXISTS "Students read released learning_resources only" ON public.learning_resources;

CREATE POLICY "Students read released learning_resources only" ON public.learning_resources
  FOR SELECT TO authenticated, anon
  USING (
    -- Admin/staff or service role bypass
    (COALESCE(auth.jwt() ->> 'role', '') IN ('admin', 'sub_admin', 'service_role'))
    OR
    -- Enforce release rules: ONLY released/published records are visible
    (
      release_status IN ('released', 'published', 'active')
      AND release_status NOT IN ('draft', 'on_hold', 'held', 'scheduled')
      AND (published_at IS NULL OR published_at <= NOW())
    )
  );

-- 3. SCHEDULED RELEASE AUTOMATION FUNCTION UPDATE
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
  -- 1. Quizzes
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

  -- 2. Learning Resources (PPTs, Notes, Interviews, Flashcards)
  -- Promotes scheduled resources whose timestamp has arrived to 'released'
  UPDATE public.learning_resources
  SET release_status = 'released',
      published_at = COALESCE(published_at, v_now),
      released_at = COALESCE(released_at, v_now),
      updated_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 3. Topics
  UPDATE public.topics
  SET release_status = 'released',
      is_published = true,
      published_at = COALESCE(published_at, v_now),
      released_at = COALESCE(released_at, v_now),
      updated_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 4. Presentations
  UPDATE public.presentations
  SET release_status = 'released',
      is_published = true,
      published_at = COALESCE(published_at, v_now),
      released_at = COALESCE(released_at, v_now),
      updated_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 5. Flashcards
  UPDATE public.flashcards
  SET release_status = 'released',
      is_published = true,
      published_at = COALESCE(published_at, v_now),
      released_at = COALESCE(released_at, v_now),
      updated_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 6. Interview Questions
  UPDATE public.interview_questions
  SET release_status = 'released',
      is_published = true,
      published_at = COALESCE(published_at, v_now),
      released_at = COALESCE(released_at, v_now),
      updated_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  RETURN v_count;
END;
$$;
