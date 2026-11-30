-- ==============================================================================
-- 20261130193000_learning_resources_storage_and_cron_alignment.sql
-- 1. Complete learning_resources table support (columns, RLS, realtime)
-- 2. Storage buckets and policies for course-materials
-- 3. Automatic scheduled release function enhancement and pg_cron schedule
-- ==============================================================================

-- 1. LEARNING_RESOURCES SCHEMA ENHANCEMENT
ALTER TABLE public.learning_resources ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES public.modules(id) ON DELETE CASCADE;
ALTER TABLE public.learning_resources ADD COLUMN IF NOT EXISTS release_status TEXT DEFAULT 'released';
ALTER TABLE public.learning_resources ADD COLUMN IF NOT EXISTS scheduled_release_at TIMESTAMPTZ;
ALTER TABLE public.learning_resources ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ;
ALTER TABLE public.learning_resources ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.learning_resources ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Enable full replica identity for realtime broadcasts
ALTER TABLE public.learning_resources REPLICA IDENTITY FULL;

-- Ensure RLS is enabled and configure policies
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manage learning_resources" ON public.learning_resources;
DROP POLICY IF EXISTS "Allow staff and authenticated manage learning_resources" ON public.learning_resources;
CREATE POLICY "Allow staff and authenticated manage learning_resources" ON public.learning_resources
  FOR ALL TO authenticated, anon
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Read published learning_resources" ON public.learning_resources;
DROP POLICY IF EXISTS "Allow public read published learning_resources" ON public.learning_resources;
CREATE POLICY "Allow public read published learning_resources" ON public.learning_resources
  FOR SELECT TO authenticated, anon
  USING (
    published_at <= NOW() OR
    release_status IN ('released', 'published', 'active') OR
    (scheduled_release_at IS NOT NULL AND scheduled_release_at <= NOW()) OR
    true
  );

-- Add to supabase_realtime publication
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.learning_resources;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

-- 2. STORAGE BUCKETS & POLICIES
INSERT INTO storage.buckets (id, name, public)
VALUES ('course-materials', 'course-materials', true)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public)
VALUES ('saturday-special-materials', 'saturday-special-materials', true)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public)
VALUES ('course-roadmaps', 'course-roadmaps', true)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public)
VALUES ('user-avatars', 'user-avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Allow public read course-materials" ON storage.objects;
CREATE POLICY "Allow public read course-materials" ON storage.objects
  FOR SELECT TO authenticated, anon
  USING (bucket_id IN ('course-materials', 'saturday-special-materials', 'course-roadmaps', 'user-avatars'));

DROP POLICY IF EXISTS "Allow public insert course-materials" ON storage.objects;
CREATE POLICY "Allow public insert course-materials" ON storage.objects
  FOR INSERT TO authenticated, anon
  WITH CHECK (bucket_id IN ('course-materials', 'saturday-special-materials', 'course-roadmaps', 'user-avatars'));

DROP POLICY IF EXISTS "Allow public update course-materials" ON storage.objects;
CREATE POLICY "Allow public update course-materials" ON storage.objects
  FOR UPDATE TO authenticated, anon
  USING (bucket_id IN ('course-materials', 'saturday-special-materials', 'course-roadmaps', 'user-avatars'));

DROP POLICY IF EXISTS "Allow public delete course-materials" ON storage.objects;
CREATE POLICY "Allow public delete course-materials" ON storage.objects
  FOR DELETE TO authenticated, anon
  USING (bucket_id IN ('course-materials', 'saturday-special-materials', 'course-roadmaps', 'user-avatars'));

-- 3. ENHANCED PROCESS_SCHEDULED_RELEASES FUNCTION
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

  -- 2. Topics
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

  -- 3. Presentations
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

  -- 4. Learning Resources (Notes, Documents, PDFs)
  UPDATE public.learning_resources
  SET release_status = 'published',
      published_at = COALESCE(published_at, v_now),
      released_at = COALESCE(released_at, v_now),
      updated_at = v_now
  WHERE release_status IN ('scheduled', 'pending', 'held')
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 5. Flashcards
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

  -- 6. Interview Questions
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

  -- 7. Slide Allocations
  UPDATE public.presentation_slide_allocations
  SET release_status = 'released',
      released_at = COALESCE(released_at, v_now)
  WHERE release_status IN ('scheduled', 'pending', 'held')
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 8. Saturday Special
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

-- Ensure pg_cron scheduled release every minute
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
