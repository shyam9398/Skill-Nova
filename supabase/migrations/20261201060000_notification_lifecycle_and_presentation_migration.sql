-- ==============================================================================
-- 20261201060000_notification_lifecycle_and_presentation_migration.sql
-- 1. Student Notification 1-Hour Expiry Lifecycle (clicked_at, expires_at, cleanup)
-- 2. Migrate any existing presentations into public.learning_resources
-- ==============================================================================

-- 1. NOTIFICATIONS ENHANCEMENT FOR 1-HOUR EXPIRY LIFECYCLE
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS clicked_at TIMESTAMPTZ;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_notifications_expires ON public.notifications(expires_at) WHERE clicked_at IS NOT NULL;

-- Atomic click & schedule expiry function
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

-- Server-side cleanup function for expired notifications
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

-- Update process_scheduled_releases to also clean up expired notifications automatically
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

  -- 2. Learning Resources (PPTs, Notes, Interviews, Flashcards, Videos)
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

  -- 3. Automatic Cleanup of Expired Student Notifications
  PERFORM public.cleanup_expired_notifications();

  RETURN v_count;
END;
$$;

-- 2. MIGRATE EXISTING PPTs FROM presentations TABLE INTO learning_resources
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'presentations') THEN
    INSERT INTO public.learning_resources (
      course_id,
      module_id,
      topic_id,
      title,
      resource_type,
      url,
      is_external,
      release_status,
      scheduled_release_at,
      released_at,
      published_at,
      created_at,
      updated_at
    )
    SELECT
      p.course_id,
      p.module_id,
      COALESCE(
        (SELECT t.id FROM public.topics t WHERE t.module_id = p.module_id LIMIT 1),
        (SELECT t.id FROM public.topics t WHERE t.course_id = p.course_id LIMIT 1),
        (SELECT t.id FROM public.topics t LIMIT 1)
      ) AS topic_id,
      p.title,
      'presentation' AS resource_type,
      p.ppt_url AS url,
      true AS is_external,
      COALESCE(p.release_status, CASE WHEN p.is_published = false THEN 'on_hold' ELSE 'released' END),
      p.scheduled_release_at,
      p.released_at,
      COALESCE(p.published_at, p.created_at),
      p.created_at,
      COALESCE(p.updated_at, p.created_at)
    FROM public.presentations p
    WHERE p.ppt_url IS NOT NULL 
      AND p.ppt_url != ''
      AND NOT EXISTS (
        SELECT 1 FROM public.learning_resources lr
        WHERE lr.resource_type = 'presentation' 
          AND (lr.url = p.ppt_url OR (p.title IS NOT NULL AND lr.title = p.title))
      )
      AND EXISTS (SELECT 1 FROM public.topics);
  END IF;
END $$;
