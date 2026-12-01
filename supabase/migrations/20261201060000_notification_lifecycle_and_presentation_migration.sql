-- ==============================================================================
-- 20261201060000_notification_lifecycle_and_presentation_migration.sql
-- 1. Student Notification 1-Hour Expiry Lifecycle (clicked_at, expires_at, cleanup)
-- 2. Constraint & FK Cascade Safety (no unintended multi-resource deletion)
-- 3. Strict RLS for Admin, Sub-Admin (course-scoped), and Students (released only)
-- 4. Resource-Announcement / Notification Sync Triggers (release, edit, hold, delete)
-- 5. Scheduled Release Engine (pg_cron every 1 minute)
-- ==============================================================================

-- 1. NOTIFICATIONS ENHANCEMENT FOR 1-HOUR EXPIRY LIFECYCLE
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS clicked_at TIMESTAMPTZ;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_notifications_expires ON public.notifications(expires_at) WHERE clicked_at IS NOT NULL;

CREATE OR REPLACE FUNCTION public.click_notification(p_notification_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_expires TIMESTAMPTZ := v_now + INTERVAL '1 hour';
  v_result RECORD;
BEGIN
  UPDATE public.notifications
  SET read = true,
      clicked_at = COALESCE(clicked_at, v_now),
      expires_at = COALESCE(expires_at, v_expires)
  WHERE id = p_notification_id
    AND (user_id = auth.uid() OR public.is_sub_admin_or_admin(auth.uid()))
  RETURNING id, read, clicked_at, expires_at INTO v_result;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Notification not found');
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'id', v_result.id,
    'read', v_result.read,
    'clicked_at', v_result.clicked_at,
    'expires_at', v_result.expires_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.cleanup_expired_notifications()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INT := 0;
BEGIN
  DELETE FROM public.notifications
  WHERE clicked_at IS NOT NULL
    AND expires_at IS NOT NULL
    AND expires_at <= NOW();
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

-- 2. CONSTRAINT & CASCADE SAFETY (PREVENT MULTI-RESOURCE DELETION)
ALTER TABLE public.topics DROP CONSTRAINT IF EXISTS topics_release_status_check;
ALTER TABLE public.topics ADD CONSTRAINT topics_release_status_check
  CHECK (release_status IN ('draft', 'held', 'hold', 'on_hold', 'scheduled', 'pending', 'released', 'published', 'active', 'archived'));

DO $$
BEGIN
  -- Decouple learning_resources from cascading topic deletion without touching existing rows
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'learning_resources' AND column_name = 'topic_id' AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE public.learning_resources ALTER COLUMN topic_id DROP NOT NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'learning_resources_topic_id_fkey' AND table_name = 'learning_resources') THEN
    ALTER TABLE public.learning_resources DROP CONSTRAINT learning_resources_topic_id_fkey;
    ALTER TABLE public.learning_resources ADD CONSTRAINT learning_resources_topic_id_fkey
      FOREIGN KEY (topic_id) REFERENCES public.topics(id) ON DELETE SET NULL;
  END IF;

  -- Decouple generated_summaries from cascading topic deletion without touching existing rows
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'generated_summaries' AND column_name = 'topic_id' AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE public.generated_summaries ALTER COLUMN topic_id DROP NOT NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'generated_summaries_topic_id_fkey' AND table_name = 'generated_summaries') THEN
    ALTER TABLE public.generated_summaries DROP CONSTRAINT generated_summaries_topic_id_fkey;
    ALTER TABLE public.generated_summaries ADD CONSTRAINT generated_summaries_topic_id_fkey
      FOREIGN KEY (topic_id) REFERENCES public.topics(id) ON DELETE SET NULL;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'flashcards_topic_id_fkey' AND table_name = 'flashcards') THEN
    ALTER TABLE public.flashcards DROP CONSTRAINT flashcards_topic_id_fkey;
    ALTER TABLE public.flashcards ADD CONSTRAINT flashcards_topic_id_fkey
      FOREIGN KEY (topic_id) REFERENCES public.topics(id) ON DELETE SET NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'interview_questions_topic_id_fkey' AND table_name = 'interview_questions') THEN
    ALTER TABLE public.interview_questions DROP CONSTRAINT interview_questions_topic_id_fkey;
    ALTER TABLE public.interview_questions ADD CONSTRAINT interview_questions_topic_id_fkey
      FOREIGN KEY (topic_id) REFERENCES public.topics(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 3. SECURE RLS POLICIES (ADMIN, COURSE-SCOPED SUB-ADMIN, RELEASED-ONLY STUDENTS)
-- A. learning_resources
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow staff full access to learning_resources" ON public.learning_resources;
DROP POLICY IF EXISTS "Allow staff and authenticated manage learning_resources" ON public.learning_resources;
DROP POLICY IF EXISTS "Students read released learning_resources only" ON public.learning_resources;
DROP POLICY IF EXISTS "Staff manage permitted learning_resources" ON public.learning_resources;
DROP POLICY IF EXISTS "Students read eligible learning_resources" ON public.learning_resources;

CREATE POLICY "Staff manage permitted learning_resources" ON public.learning_resources
  FOR ALL TO authenticated
  USING (public.can_manage_course(auth.uid(), course_id))
  WITH CHECK (public.can_manage_course(auth.uid(), course_id));

CREATE POLICY "Students read eligible learning_resources" ON public.learning_resources
  FOR SELECT TO authenticated
  USING (
    public.is_sub_admin_or_admin(auth.uid())
    OR (
      release_status IN ('released', 'published', 'active')
      AND (scheduled_release_at IS NULL OR scheduled_release_at <= NOW())
      AND (published_at IS NULL OR published_at <= NOW())
    )
  );

-- B. presentations
ALTER TABLE public.presentations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow staff and authenticated manage presentations" ON public.presentations;
DROP POLICY IF EXISTS "Read released presentations or Staff" ON public.presentations;
DROP POLICY IF EXISTS "Staff manage presentations" ON public.presentations;
DROP POLICY IF EXISTS "Staff manage permitted presentations" ON public.presentations;
DROP POLICY IF EXISTS "Students read eligible presentations" ON public.presentations;

CREATE POLICY "Staff manage permitted presentations" ON public.presentations
  FOR ALL TO authenticated
  USING (public.can_manage_course(auth.uid(), course_id))
  WITH CHECK (public.can_manage_course(auth.uid(), course_id));

CREATE POLICY "Students read eligible presentations" ON public.presentations
  FOR SELECT TO authenticated
  USING (
    public.is_sub_admin_or_admin(auth.uid())
    OR (
      COALESCE(is_published, true) = true
      AND release_status IN ('released', 'published', 'active')
      AND (scheduled_release_at IS NULL OR scheduled_release_at <= NOW())
      AND (published_at IS NULL OR published_at <= NOW())
    )
  );

-- C. topics
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow staff and authenticated manage topics" ON public.topics;
DROP POLICY IF EXISTS "Read released topics or Staff" ON public.topics;
DROP POLICY IF EXISTS "Staff manage topics" ON public.topics;
DROP POLICY IF EXISTS "Staff manage permitted topics" ON public.topics;
DROP POLICY IF EXISTS "Students read eligible topics" ON public.topics;

CREATE POLICY "Staff manage permitted topics" ON public.topics
  FOR ALL TO authenticated
  USING (public.can_manage_course(auth.uid(), course_id))
  WITH CHECK (public.can_manage_course(auth.uid(), course_id));

CREATE POLICY "Students read eligible topics" ON public.topics
  FOR SELECT TO authenticated
  USING (
    public.is_sub_admin_or_admin(auth.uid())
    OR (
      COALESCE(is_published, true) = true
      AND release_status IN ('released', 'published', 'active')
      AND (scheduled_release_at IS NULL OR scheduled_release_at <= NOW())
    )
  );

-- D. flashcards
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow staff and authenticated manage flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Allow public read published flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Staff manage flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Read published flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Staff manage permitted flashcards" ON public.flashcards;
DROP POLICY IF EXISTS "Students read eligible flashcards" ON public.flashcards;

CREATE POLICY "Staff manage permitted flashcards" ON public.flashcards
  FOR ALL TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR (course_id IS NOT NULL AND public.can_manage_course(auth.uid(), course_id))
    OR (course_id IS NULL AND public.is_sub_admin_or_admin(auth.uid()))
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (course_id IS NOT NULL AND public.can_manage_course(auth.uid(), course_id))
    OR (course_id IS NULL AND public.is_sub_admin_or_admin(auth.uid()))
  );

CREATE POLICY "Students read eligible flashcards" ON public.flashcards
  FOR SELECT TO authenticated
  USING (
    public.is_sub_admin_or_admin(auth.uid())
    OR (
      COALESCE(is_published, true) = true
      AND release_status IN ('released', 'published', 'active')
      AND (scheduled_release_at IS NULL OR scheduled_release_at <= NOW())
    )
  );

-- E. interview_questions
ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow staff and authenticated manage interview questions" ON public.interview_questions;
DROP POLICY IF EXISTS "Allow public read published interview questions" ON public.interview_questions;
DROP POLICY IF EXISTS "Staff manage interview questions" ON public.interview_questions;
DROP POLICY IF EXISTS "Read published interview questions" ON public.interview_questions;
DROP POLICY IF EXISTS "Staff manage permitted interview questions" ON public.interview_questions;
DROP POLICY IF EXISTS "Students read eligible interview questions" ON public.interview_questions;

CREATE POLICY "Staff manage permitted interview questions" ON public.interview_questions
  FOR ALL TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR (course_id IS NOT NULL AND public.can_manage_course(auth.uid(), course_id))
    OR (course_id IS NULL AND public.is_sub_admin_or_admin(auth.uid()))
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (course_id IS NOT NULL AND public.can_manage_course(auth.uid(), course_id))
    OR (course_id IS NULL AND public.is_sub_admin_or_admin(auth.uid()))
  );

CREATE POLICY "Students read eligible interview questions" ON public.interview_questions
  FOR SELECT TO authenticated
  USING (
    public.is_sub_admin_or_admin(auth.uid())
    OR (
      COALESCE(is_published, true) = true
      AND release_status IN ('released', 'published', 'active')
      AND (scheduled_release_at IS NULL OR scheduled_release_at <= NOW())
    )
  );

-- 4. RESOURCE NOTIFICATION SYNCHRONIZATION TRIGGERS
CREATE OR REPLACE FUNCTION public.handle_topic_release_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_label TEXT;
  v_prefix TEXT;
  v_is_released BOOLEAN;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.notifications WHERE dedupe_key LIKE 'topic_release:' || OLD.id::TEXT || ':%';
    RETURN OLD;
  END IF;

  IF NEW.title = '__module_resources_container__' THEN
    RETURN NEW;
  END IF;

  v_prefix := 'topic_release:' || NEW.id::TEXT;
  v_is_released := (
    COALESCE(NEW.is_published, true) = true
    AND NEW.release_status IN ('released', 'published', 'active')
    AND (NEW.scheduled_release_at IS NULL OR NEW.scheduled_release_at <= NOW())
  );

  IF NOT v_is_released THEN
    DELETE FROM public.notifications WHERE dedupe_key LIKE v_prefix || ':%';
    RETURN NEW;
  END IF;

  v_label := CASE LOWER(COALESCE(NEW.resource_type, 'resource'))
    WHEN 'video' THEN 'Video Lesson'
    WHEN 'ppt' THEN 'Presentation (PPT)'
    WHEN 'notes' THEN 'Notes / PDF'
    WHEN 'interview' THEN 'Interview Guide'
    ELSE 'Learning Resource'
  END;

  IF TG_OP = 'UPDATE' AND OLD.release_status IN ('released', 'published', 'active') AND OLD.is_published = true THEN
    UPDATE public.notifications
    SET title = 'New ' || v_label || ': ' || NEW.title,
        message = COALESCE(NULLIF(NEW.description, ''), v_label || ' is now available in your course.'),
        link = '/student/courses/' || NEW.course_id::TEXT || '?module=' || COALESCE(NEW.module_id::TEXT, '') || '&type=' || COALESCE(NEW.resource_type, 'video')
    WHERE dedupe_key LIKE v_prefix || ':%';
  ELSE
    PERFORM public.notify_students_for_content(
      NEW.course_id,
      'New ' || v_label || ': ' || NEW.title,
      COALESCE(NULLIF(NEW.description, ''), v_label || ' is now available in your course.'),
      'resource',
      '/student/courses/' || NEW.course_id::TEXT || '?module=' || COALESCE(NEW.module_id::TEXT, '') || '&type=' || COALESCE(NEW.resource_type, 'video'),
      v_prefix
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_topic_release_notify ON public.topics;
CREATE TRIGGER trg_topic_release_notify
  AFTER INSERT OR UPDATE OR DELETE ON public.topics
  FOR EACH ROW EXECUTE FUNCTION public.handle_topic_release_notification();

CREATE OR REPLACE FUNCTION public.handle_learning_resource_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefix TEXT;
  v_is_released BOOLEAN;
  v_type TEXT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.notifications WHERE dedupe_key LIKE 'lr_release:' || OLD.id::TEXT || ':%';
    RETURN OLD;
  END IF;

  v_prefix := 'lr_release:' || NEW.id::TEXT;
  v_is_released := (
    NEW.release_status IN ('released', 'published', 'active')
    AND (NEW.scheduled_release_at IS NULL OR NEW.scheduled_release_at <= NOW())
    AND (NEW.published_at IS NULL OR NEW.published_at <= NOW())
  );

  IF NOT v_is_released THEN
    DELETE FROM public.notifications WHERE dedupe_key LIKE v_prefix || ':%';
    RETURN NEW;
  END IF;

  v_type := CASE WHEN LOWER(COALESCE(NEW.resource_type, 'notes')) IN ('presentation', 'ppt') THEN 'ppt' ELSE 'notes' END;

  IF TG_OP = 'UPDATE' AND OLD.release_status IN ('released', 'published', 'active') THEN
    UPDATE public.notifications
    SET title = 'New Material: ' || NEW.title,
        message = 'Updated learning material is available in your course.',
        link = '/student/courses/' || NEW.course_id::TEXT || '?module=' || COALESCE(NEW.module_id::TEXT, '') || '&type=' || v_type
    WHERE dedupe_key LIKE v_prefix || ':%';
  ELSE
    PERFORM public.notify_students_for_content(
      NEW.course_id,
      'New Material: ' || NEW.title,
      'Study notes & documents are now available in your course.',
      'resource',
      '/student/courses/' || NEW.course_id::TEXT || '?module=' || COALESCE(NEW.module_id::TEXT, '') || '&type=' || v_type,
      v_prefix
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_learning_resource_notify ON public.learning_resources;
CREATE TRIGGER trg_learning_resource_notify
  AFTER INSERT OR UPDATE OR DELETE ON public.learning_resources
  FOR EACH ROW EXECUTE FUNCTION public.handle_learning_resource_notification();

CREATE OR REPLACE FUNCTION public.handle_presentation_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefix TEXT;
  v_is_released BOOLEAN;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.notifications WHERE dedupe_key LIKE 'pres_release:' || OLD.id::TEXT || ':%';
    RETURN OLD;
  END IF;

  v_prefix := 'pres_release:' || NEW.id::TEXT;
  v_is_released := (
    COALESCE(NEW.is_published, true) = true
    AND NEW.release_status IN ('released', 'published', 'active')
    AND (NEW.scheduled_release_at IS NULL OR NEW.scheduled_release_at <= NOW())
  );

  IF NOT v_is_released THEN
    DELETE FROM public.notifications WHERE dedupe_key LIKE v_prefix || ':%';
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.release_status IN ('released', 'published', 'active') AND OLD.is_published = true THEN
    UPDATE public.notifications
    SET title = 'New PPT Presentation: ' || NEW.title,
        message = COALESCE(NULLIF(NEW.description, ''), 'Presentation slides are now available in your course.'),
        link = '/student/courses/' || NEW.course_id::TEXT || '?module=' || COALESCE(NEW.module_id::TEXT, '') || '&type=ppt'
    WHERE dedupe_key LIKE v_prefix || ':%';
  ELSE
    PERFORM public.notify_students_for_content(
      NEW.course_id,
      'New PPT Presentation: ' || NEW.title,
      COALESCE(NULLIF(NEW.description, ''), 'Presentation slides are now available in your course.'),
      'resource',
      '/student/courses/' || NEW.course_id::TEXT || '?module=' || COALESCE(NEW.module_id::TEXT, '') || '&type=ppt',
      v_prefix
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_presentation_notify ON public.presentations;
CREATE TRIGGER trg_presentation_notify
  AFTER INSERT OR UPDATE OR DELETE ON public.presentations
  FOR EACH ROW EXECUTE FUNCTION public.handle_presentation_notification();

CREATE OR REPLACE FUNCTION public.handle_interview_question_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefix TEXT;
  v_is_released BOOLEAN;
  v_title TEXT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.notifications WHERE dedupe_key LIKE 'iq_release:' || OLD.id::TEXT || ':%';
    RETURN OLD;
  END IF;

  v_prefix := 'iq_release:' || NEW.id::TEXT;
  v_is_released := (
    COALESCE(NEW.is_published, true) = true
    AND NEW.release_status IN ('released', 'published', 'active')
    AND (NEW.scheduled_release_at IS NULL OR NEW.scheduled_release_at <= NOW())
  );

  IF NOT v_is_released OR NEW.course_id IS NULL THEN
    DELETE FROM public.notifications WHERE dedupe_key LIKE v_prefix || ':%';
    RETURN NEW;
  END IF;

  v_title := COALESCE(NULLIF(NEW.title, ''), LEFT(NEW.question, 60));

  IF TG_OP = 'UPDATE' AND OLD.release_status IN ('released', 'published', 'active') AND OLD.is_published = true THEN
    UPDATE public.notifications
    SET title = 'New Interview Prep: ' || v_title,
        message = COALESCE(NULLIF(NEW.description, ''), 'Interview questions & guide are now available.'),
        link = '/student/courses/' || NEW.course_id::TEXT || '?module=' || COALESCE(NEW.module_id::TEXT, '') || '&type=interview'
    WHERE dedupe_key LIKE v_prefix || ':%';
  ELSE
    PERFORM public.notify_students_for_content(
      NEW.course_id,
      'New Interview Prep: ' || v_title,
      COALESCE(NULLIF(NEW.description, ''), 'Interview questions & guide are now available.'),
      'resource',
      '/student/courses/' || NEW.course_id::TEXT || '?module=' || COALESCE(NEW.module_id::TEXT, '') || '&type=interview',
      v_prefix
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_interview_question_notify ON public.interview_questions;
CREATE TRIGGER trg_interview_question_notify
  AFTER INSERT OR UPDATE OR DELETE ON public.interview_questions
  FOR EACH ROW EXECUTE FUNCTION public.handle_interview_question_notification();

CREATE OR REPLACE FUNCTION public.handle_flashcard_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefix TEXT;
  v_is_released BOOLEAN;
  v_title TEXT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.notifications WHERE dedupe_key LIKE 'fc_release:' || OLD.id::TEXT || ':%';
    RETURN OLD;
  END IF;

  v_prefix := 'fc_release:' || NEW.id::TEXT;
  v_is_released := (
    COALESCE(NEW.is_published, true) = true
    AND NEW.release_status IN ('released', 'published', 'active')
    AND (NEW.scheduled_release_at IS NULL OR NEW.scheduled_release_at <= NOW())
  );

  IF NOT v_is_released OR NEW.course_id IS NULL THEN
    DELETE FROM public.notifications WHERE dedupe_key LIKE v_prefix || ':%';
    RETURN NEW;
  END IF;

  v_title := COALESCE(NULLIF(NEW.title, ''), LEFT(NEW.question, 60));

  PERFORM public.notify_students_for_content(
    NEW.course_id,
    'New Flashcards: ' || v_title,
    'Interactive flashcards are now available in your course module.',
    'resource',
    '/student/courses/' || NEW.course_id::TEXT || '?module=' || COALESCE(NEW.module_id::TEXT, '') || '&type=flashcards',
    v_prefix
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_flashcard_notify ON public.flashcards;
CREATE TRIGGER trg_flashcard_notify
  AFTER INSERT OR UPDATE OR DELETE ON public.flashcards
  FOR EACH ROW EXECUTE FUNCTION public.handle_flashcard_notification();

-- 5. SCHEDULED RELEASE ENGINE (PROMOTES ONLY 'scheduled' ITEMS WHOSE TIMESTAMP ARRIVED)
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

  -- 2. Learning Resources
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

  -- 3. Presentations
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

  -- 4. Topics
  UPDATE public.topics
  SET release_status = 'released',
      is_published = true,
      released_at = COALESCE(released_at, v_now),
      published_at = COALESCE(published_at, v_now),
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
      released_at = COALESCE(released_at, v_now),
      published_at = COALESCE(published_at, v_now),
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
      released_at = COALESCE(released_at, v_now),
      published_at = COALESCE(published_at, v_now),
      updated_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 7. Saturday Special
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

  -- 8. Cleanup expired student notifications (clicked > 1 hour ago)
  PERFORM public.cleanup_expired_notifications();

  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_scheduled_releases() TO authenticated;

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
