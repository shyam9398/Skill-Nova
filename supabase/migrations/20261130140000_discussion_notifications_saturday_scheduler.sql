-- ==============================================================================
-- SKILLNOVA: DISCUSSION PERSISTENCE, MENTOR REPLIES, LIKES, REAL-TIME NOTIFICATIONS,
-- PERMANENT SATURDAY SPECIAL STORAGE & SCHEDULED RELEASE SCHEDULER (pg_cron)
-- ==============================================================================

-- 1. Enable pg_cron for reliable autonomous UTC server-side scheduled releases
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- ==============================================================================
-- 2. DISCUSSION POSTS, REPLIES & LIKES NORMALIZATION
-- ==============================================================================
ALTER TABLE public.discussion_posts
  ADD COLUMN IF NOT EXISTS replies_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS likes_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS liked_by UUID[] NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS public.discussion_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.discussion_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_discussion_likes_post ON public.discussion_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_discussion_likes_user ON public.discussion_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_discussion_replies_post_created ON public.discussion_replies(post_id, created_at ASC);

ALTER TABLE public.discussion_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read discussion likes" ON public.discussion_likes;
CREATE POLICY "Authenticated read discussion likes" ON public.discussion_likes
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users insert own discussion likes" ON public.discussion_likes;
CREATE POLICY "Users insert own discussion likes" ON public.discussion_likes
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own discussion likes" ON public.discussion_likes;
CREATE POLICY "Users delete own discussion likes" ON public.discussion_likes
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Backfill existing array likes into discussion_likes & sync reply/like counts
INSERT INTO public.discussion_likes (post_id, user_id)
SELECT dp.id, uid
FROM public.discussion_posts dp,
     LATERAL unnest(COALESCE(dp.liked_by, '{}'::uuid[])) AS uid
WHERE EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = uid)
ON CONFLICT (post_id, user_id) DO NOTHING;

UPDATE public.discussion_posts dp
SET
  replies_count = (SELECT COUNT(*)::INT FROM public.discussion_replies dr WHERE dr.post_id = dp.id),
  likes_count = (SELECT COUNT(*)::INT FROM public.discussion_likes dl WHERE dl.post_id = dp.id),
  liked_by = ARRAY(SELECT dl.user_id FROM public.discussion_likes dl WHERE dl.post_id = dp.id ORDER BY dl.created_at ASC);

-- Trigger: keep discussion_posts.replies_count permanently synchronized with discussion_replies
CREATE OR REPLACE FUNCTION public.sync_discussion_reply_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post_id UUID;
BEGIN
  v_post_id := COALESCE(NEW.post_id, OLD.post_id);
  IF v_post_id IS NOT NULL THEN
    UPDATE public.discussion_posts
    SET
      replies_count = (SELECT COUNT(*)::INT FROM public.discussion_replies WHERE post_id = v_post_id),
      updated_at = NOW()
    WHERE id = v_post_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_discussion_reply_count_sync ON public.discussion_replies;
CREATE TRIGGER trg_discussion_reply_count_sync
  AFTER INSERT OR DELETE ON public.discussion_replies
  FOR EACH ROW EXECUTE FUNCTION public.sync_discussion_reply_count();

-- ==============================================================================
-- 3. NOTIFICATIONS SCHEMA HARDENING & DEDUPLICATION
-- ==============================================================================
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS dedupe_key TEXT,
  ADD COLUMN IF NOT EXISTS actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS post_id UUID REFERENCES public.discussion_posts(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_user_dedupe
  ON public.notifications(user_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread_created
  ON public.notifications(user_id, read, created_at DESC);

DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
CREATE POLICY "Users read own notifications" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users delete own notifications" ON public.notifications;
CREATE POLICY "Users delete own notifications" ON public.notifications
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Ensure staff insert policy allows admins & sub_admins cleanly
DROP POLICY IF EXISTS "Staff insert notifications" ON public.notifications;
CREATE POLICY "Staff insert notifications" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (public.is_sub_admin_or_admin(auth.uid()) OR user_id = auth.uid());

-- RPC: Toggle Discussion Like atomically (works for any authenticated student/mentor) + notifies owner once
CREATE OR REPLACE FUNCTION public.toggle_discussion_like(p_post_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_post_author_id UUID;
  v_post_title TEXT;
  v_actor_name TEXT;
  v_author_role TEXT;
  v_liked BOOLEAN := false;
  v_liked_by UUID[];
  v_count INT := 0;
  v_link TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  SELECT author_id, title
    INTO v_post_author_id, v_post_title
  FROM public.discussion_posts
  WHERE id = p_post_id;

  IF v_post_author_id IS NULL THEN
    RAISE EXCEPTION 'Discussion not found' USING ERRCODE = 'P0002';
  END IF;

  IF EXISTS (SELECT 1 FROM public.discussion_likes WHERE post_id = p_post_id AND user_id = v_uid) THEN
    DELETE FROM public.discussion_likes WHERE post_id = p_post_id AND user_id = v_uid;
    v_liked := false;
  ELSE
    INSERT INTO public.discussion_likes (post_id, user_id)
    VALUES (p_post_id, v_uid)
    ON CONFLICT (post_id, user_id) DO NOTHING;
    v_liked := true;
  END IF;

  SELECT ARRAY(
    SELECT user_id FROM public.discussion_likes
    WHERE post_id = p_post_id
    ORDER BY created_at ASC
  ) INTO v_liked_by;

  v_count := COALESCE(array_length(v_liked_by, 1), 0);

  UPDATE public.discussion_posts
  SET
    likes_count = v_count,
    liked_by = COALESCE(v_liked_by, '{}'::uuid[]),
    updated_at = NOW()
  WHERE id = p_post_id;

  IF v_liked AND v_post_author_id <> v_uid THEN
    SELECT full_name INTO v_actor_name FROM public.profiles WHERE id = v_uid;
    SELECT role::TEXT INTO v_author_role FROM public.user_roles WHERE user_id = v_post_author_id LIMIT 1;

    v_link := CASE
      WHEN v_author_role IN ('admin', 'sub_admin') THEN '/admin/discussions?tab=general_moderation&post=' || p_post_id::TEXT
      ELSE '/student/discussion?tab=general&post=' || p_post_id::TEXT
    END;

    INSERT INTO public.notifications (
      user_id, actor_id, post_id, title, message, type, link, read, dedupe_key
    )
    VALUES (
      v_post_author_id,
      v_uid,
      p_post_id,
      'New Like on Discussion',
      COALESCE(v_actor_name, 'A community member') || ' liked your discussion "' || LEFT(v_post_title, 70) || '".',
      'discussion',
      v_link,
      false,
      'discussion_like:' || p_post_id::TEXT || ':' || v_uid::TEXT
    )
    ON CONFLICT (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING;
  END IF;

  RETURN jsonb_build_object(
    'liked', v_liked,
    'likes_count', v_count,
    'liked_by', COALESCE(v_liked_by, '{}'::uuid[])
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.toggle_discussion_like(UUID) TO authenticated;

-- Trigger: Notify post owner & prior participants when student or mentor replies to a discussion
CREATE OR REPLACE FUNCTION public.handle_discussion_reply_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_post RECORD;
  v_actor_name TEXT;
  v_actor_role TEXT;
  v_is_mentor BOOLEAN;
  v_recipient RECORD;
  v_rec_role TEXT;
  v_title TEXT;
  v_message TEXT;
  v_link TEXT;
BEGIN
  SELECT id, author_id, title INTO v_post
  FROM public.discussion_posts
  WHERE id = NEW.post_id;

  IF v_post.id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT full_name INTO v_actor_name FROM public.profiles WHERE id = NEW.author_id;
  SELECT role::TEXT INTO v_actor_role FROM public.user_roles WHERE user_id = NEW.author_id LIMIT 1;
  v_is_mentor := COALESCE(v_actor_role, 'student') IN ('admin', 'sub_admin');

  v_title := CASE
    WHEN v_is_mentor THEN 'Mentor Reply: ' || LEFT(v_post.title, 65)
    ELSE 'New Reply: ' || LEFT(v_post.title, 65)
  END;

  v_message := CASE
    WHEN v_is_mentor THEN 'Mentor ' || COALESCE(v_actor_name, 'Faculty') || ' replied in "' || LEFT(v_post.title, 60) || '": ' || LEFT(NEW.content, 90)
    ELSE COALESCE(v_actor_name, 'A student') || ' replied in "' || LEFT(v_post.title, 60) || '": ' || LEFT(NEW.content, 90)
  END;

  FOR v_recipient IN (
    SELECT DISTINCT recipient_id FROM (
      SELECT v_post.author_id AS recipient_id
      UNION
      SELECT dr.author_id AS recipient_id
      FROM public.discussion_replies dr
      WHERE dr.post_id = NEW.post_id
    ) t
    WHERE recipient_id IS NOT NULL AND recipient_id <> NEW.author_id
  )
  LOOP
    SELECT role::TEXT INTO v_rec_role FROM public.user_roles WHERE user_id = v_recipient.recipient_id LIMIT 1;
    v_link := CASE
      WHEN COALESCE(v_rec_role, 'student') IN ('admin', 'sub_admin')
        THEN '/admin/discussions?tab=general_moderation&post=' || NEW.post_id::TEXT
      ELSE '/student/discussion?tab=general&post=' || NEW.post_id::TEXT
    END;

    INSERT INTO public.notifications (
      user_id, actor_id, post_id, title, message, type, link, read, dedupe_key
    )
    VALUES (
      v_recipient.recipient_id,
      NEW.author_id,
      NEW.post_id,
      v_title,
      v_message,
      CASE WHEN v_is_mentor THEN 'mentor' ELSE 'discussion' END,
      v_link,
      false,
      'discussion_reply:' || NEW.id::TEXT || ':' || v_recipient.recipient_id::TEXT
    )
    ON CONFLICT (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_discussion_reply_notify ON public.discussion_replies;
CREATE TRIGGER trg_discussion_reply_notify
  AFTER INSERT ON public.discussion_replies
  FOR EACH ROW EXECUTE FUNCTION public.handle_discussion_reply_notifications();

-- Triggers: 1-on-1 Mentor Requests & Replies Notifications
CREATE OR REPLACE FUNCTION public.handle_mentor_request_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_name TEXT;
  v_staff_id UUID;
BEGIN
  SELECT full_name INTO v_student_name FROM public.profiles WHERE id = NEW.student_id;

  FOR v_staff_id IN (
    SELECT DISTINCT uid FROM (
      SELECT NEW.mentor_id AS uid WHERE NEW.mentor_id IS NOT NULL
      UNION
      SELECT ur.user_id AS uid
      FROM public.user_roles ur
      WHERE ur.role = 'admin'
      UNION
      SELECT sa.user_id AS uid
      FROM public.sub_admins sa
      WHERE sa.assigned_courses @> ARRAY[NEW.course_id]::uuid[]
    ) staff
    WHERE uid IS NOT NULL AND uid <> NEW.student_id
  )
  LOOP
    INSERT INTO public.notifications (
      user_id, actor_id, title, message, type, link, read, dedupe_key
    )
    VALUES (
      v_staff_id,
      NEW.student_id,
      'New Mentor Doubt: ' || LEFT(NEW.doubt_title, 60),
      COALESCE(v_student_name, 'A student') || ' requested help on "' || LEFT(NEW.doubt_title, 65) || '".',
      'mentor',
      '/admin/discussions?tab=mentor_requests&request=' || NEW.id::TEXT,
      false,
      'mentor_req:' || NEW.id::TEXT || ':' || v_staff_id::TEXT
    )
    ON CONFLICT (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_mentor_request_notify ON public.mentor_requests;
CREATE TRIGGER trg_mentor_request_notify
  AFTER INSERT ON public.mentor_requests
  FOR EACH ROW EXECUTE FUNCTION public.handle_mentor_request_notifications();

CREATE OR REPLACE FUNCTION public.handle_mentor_reply_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req RECORD;
  v_actor_name TEXT;
  v_actor_role TEXT;
  v_staff_id UUID;
BEGIN
  SELECT id, student_id, course_id, mentor_id, doubt_title INTO v_req
  FROM public.mentor_requests
  WHERE id = NEW.request_id;

  IF v_req.id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT full_name INTO v_actor_name FROM public.profiles WHERE id = NEW.author_id;
  SELECT role::TEXT INTO v_actor_role FROM public.user_roles WHERE user_id = NEW.author_id LIMIT 1;

  IF COALESCE(v_actor_role, 'student') IN ('admin', 'sub_admin') THEN
    IF v_req.student_id IS NOT NULL AND v_req.student_id <> NEW.author_id THEN
      INSERT INTO public.notifications (
        user_id, actor_id, title, message, type, link, read, dedupe_key
      )
      VALUES (
        v_req.student_id,
        NEW.author_id,
        'Mentor Replied: ' || LEFT(v_req.doubt_title, 60),
        'Mentor ' || COALESCE(v_actor_name, 'Faculty') || ' answered your doubt: ' || LEFT(NEW.content, 90),
        'mentor',
        '/student/discussion?tab=mentor&request=' || NEW.request_id::TEXT,
        false,
        'mentor_reply:' || NEW.id::TEXT || ':' || v_req.student_id::TEXT
      )
      ON CONFLICT (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING;
    END IF;
  ELSE
    FOR v_staff_id IN (
      SELECT DISTINCT uid FROM (
        SELECT v_req.mentor_id AS uid WHERE v_req.mentor_id IS NOT NULL
        UNION
        SELECT ur.user_id AS uid FROM public.user_roles ur WHERE ur.role = 'admin'
        UNION
        SELECT sa.user_id AS uid FROM public.sub_admins sa WHERE sa.assigned_courses @> ARRAY[v_req.course_id]::uuid[]
      ) s
      WHERE uid IS NOT NULL AND uid <> NEW.author_id
    )
    LOOP
      INSERT INTO public.notifications (
        user_id, actor_id, title, message, type, link, read, dedupe_key
      )
      VALUES (
        v_staff_id,
        NEW.author_id,
        'Student Follow-up: ' || LEFT(v_req.doubt_title, 60),
        COALESCE(v_actor_name, 'A student') || ' replied on mentor thread: ' || LEFT(NEW.content, 90),
        'mentor',
        '/admin/discussions?tab=mentor_requests&request=' || NEW.request_id::TEXT,
        false,
        'mentor_reply:' || NEW.id::TEXT || ':' || v_staff_id::TEXT
      )
      ON CONFLICT (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_mentor_reply_notify ON public.mentor_request_replies;
CREATE TRIGGER trg_mentor_reply_notify
  AFTER INSERT ON public.mentor_request_replies
  FOR EACH ROW EXECUTE FUNCTION public.handle_mentor_reply_notifications();

-- ==============================================================================
-- 4. SATURDAY SPECIAL PERMANENT RESOURCES & BUCKET
-- ==============================================================================
ALTER TABLE public.saturday_special
  ADD COLUMN IF NOT EXISTS release_status TEXT NOT NULL DEFAULT 'released',
  ADD COLUMN IF NOT EXISTS scheduled_release_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ppt_url TEXT,
  ADD COLUMN IF NOT EXISTS notes_url TEXT,
  ADD COLUMN IF NOT EXISTS doc_url TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE TABLE IF NOT EXISTS public.saturday_special_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.saturday_special(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('ppt', 'pdf', 'notes', 'doc', 'video', 'image', 'other')),
  file_name TEXT,
  mime_type TEXT,
  file_size_bytes BIGINT,
  storage_bucket TEXT,
  storage_path TEXT,
  external_url TEXT,
  release_status TEXT NOT NULL DEFAULT 'released' CHECK (release_status IN ('released', 'hold', 'scheduled')),
  scheduled_release_at TIMESTAMPTZ,
  is_published BOOLEAN NOT NULL DEFAULT true,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sat_resources_session ON public.saturday_special_resources(session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sat_resources_release ON public.saturday_special_resources(release_status, is_published, scheduled_release_at);
CREATE INDEX IF NOT EXISTS idx_sat_sessions_release ON public.saturday_special(release_status, is_published, scheduled_release_at);

ALTER TABLE public.saturday_special_resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read published saturday resources or Staff" ON public.saturday_special_resources;
CREATE POLICY "Students read published saturday resources or Staff" ON public.saturday_special_resources
  FOR SELECT TO authenticated
  USING (
    public.is_sub_admin_or_admin(auth.uid())
    OR (release_status = 'released' AND is_published = true)
  );

DROP POLICY IF EXISTS "Staff manage saturday resources" ON public.saturday_special_resources;
CREATE POLICY "Staff manage saturday resources" ON public.saturday_special_resources
  FOR ALL TO authenticated
  USING (public.is_sub_admin_or_admin(auth.uid()))
  WITH CHECK (public.is_sub_admin_or_admin(auth.uid()));

-- Ensure students only see released Saturday Special sessions unless Staff
DROP POLICY IF EXISTS "Public read saturday special" ON public.saturday_special;
DROP POLICY IF EXISTS "Read released saturday special or Staff" ON public.saturday_special;
CREATE POLICY "Read released saturday special or Staff" ON public.saturday_special
  FOR SELECT TO anon, authenticated
  USING (
    public.is_sub_admin_or_admin(auth.uid())
    OR (release_status = 'released' AND is_published = true)
  );

-- Create permanent private bucket for Saturday Special files (PPT, PDF, DOC/DOCX, Notes, Videos, Images)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'storage') THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('saturday-special-materials', 'saturday-special-materials', false)
    ON CONFLICT (id) DO NOTHING;

    DROP POLICY IF EXISTS "Authenticated read saturday special materials" ON storage.objects;
    CREATE POLICY "Authenticated read saturday special materials" ON storage.objects
      FOR SELECT TO authenticated
      USING (bucket_id = 'saturday-special-materials');

    DROP POLICY IF EXISTS "Staff manage saturday special materials" ON storage.objects;
    CREATE POLICY "Staff manage saturday special materials" ON storage.objects
      FOR ALL TO authenticated
      USING (bucket_id = 'saturday-special-materials' AND public.is_sub_admin_or_admin(auth.uid()))
      WITH CHECK (bucket_id = 'saturday-special-materials' AND public.is_sub_admin_or_admin(auth.uid()));
  END IF;
END $$;

-- ==============================================================================
-- 5. FLASHCARDS & INTERVIEW QUESTIONS SCHEDULE SUPPORT
-- ==============================================================================
ALTER TABLE public.flashcards
  ADD COLUMN IF NOT EXISTS release_status TEXT NOT NULL DEFAULT 'released',
  ADD COLUMN IF NOT EXISTS scheduled_release_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ;

ALTER TABLE public.interview_questions
  ADD COLUMN IF NOT EXISTS release_status TEXT NOT NULL DEFAULT 'released',
  ADD COLUMN IF NOT EXISTS scheduled_release_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ;

-- ==============================================================================
-- 6. SHARED NOTIFICATION DISPATCH HELPER & CONTENT RELEASE TRIGGERS
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.notify_students_for_content(
  p_course_id UUID,
  p_title TEXT,
  p_message TEXT,
  p_type TEXT,
  p_link TEXT,
  p_dedupe_prefix TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_course_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, message, type, link, read, dedupe_key)
    SELECT DISTINCT
      ce.student_id,
      p_title,
      p_message,
      p_type,
      p_link,
      false,
      p_dedupe_prefix || ':' || ce.student_id::TEXT
    FROM public.course_enrollments ce
    LEFT JOIN public.students st ON st.user_id = ce.student_id
    WHERE ce.course_id = p_course_id
      AND ce.status IN ('enrolled', 'completed')
      AND COALESCE(st.status, 'active') = 'active'
    ON CONFLICT (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING;
  ELSE
    INSERT INTO public.notifications (user_id, title, message, type, link, read, dedupe_key)
    SELECT DISTINCT
      ur.user_id,
      p_title,
      p_message,
      p_type,
      p_link,
      false,
      p_dedupe_prefix || ':' || ur.user_id::TEXT
    FROM public.user_roles ur
    LEFT JOIN public.students st ON st.user_id = ur.user_id
    WHERE ur.role = 'student'
      AND COALESCE(st.status, 'active') = 'active'
    ON CONFLICT (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING;
  END IF;
END;
$$;

-- Trigger: Topics (Notes, Videos, PPTs, Documents) released
CREATE OR REPLACE FUNCTION public.handle_topic_release_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_label TEXT;
BEGIN
  IF NEW.release_status = 'released' AND NEW.is_published = true THEN
    IF TG_OP = 'INSERT' OR (OLD.release_status IS DISTINCT FROM 'released' OR OLD.is_published IS DISTINCT FROM true) THEN
      v_label := CASE LOWER(COALESCE(NEW.resource_type, 'resource'))
        WHEN 'video' THEN 'Video Lesson'
        WHEN 'ppt' THEN 'Presentation (PPT)'
        WHEN 'notes' THEN 'Notes / PDF'
        WHEN 'interview' THEN 'Interview Guide'
        ELSE 'Learning Resource'
      END;

      PERFORM public.notify_students_for_content(
        NEW.course_id,
        'New ' || v_label || ': ' || NEW.title,
        COALESCE(NULLIF(NEW.description, ''), v_label || ' is now available in your course.'),
        'resource',
        '/student/courses/' || NEW.course_id::TEXT,
        'topic_release:' || NEW.id::TEXT
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_topic_release_notify ON public.topics;
CREATE TRIGGER trg_topic_release_notify
  AFTER INSERT OR UPDATE ON public.topics
  FOR EACH ROW EXECUTE FUNCTION public.handle_topic_release_notification();

-- Trigger: Quizzes published / becoming active
CREATE OR REPLACE FUNCTION public.handle_quiz_release_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'active' THEN
    IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'active' THEN
      PERFORM public.notify_students_for_content(
        NEW.course_id,
        'Quiz Live Now: ' || NEW.title,
        COALESCE(NULLIF(NEW.description, ''), 'New assessment is now open (' || NEW.duration_minutes || ' mins, ' || NEW.total_marks || ' marks).'),
        'quiz',
        '/student/quizzes',
        'quiz_release:' || NEW.id::TEXT
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_quiz_release_notify ON public.quizzes;
CREATE TRIGGER trg_quiz_release_notify
  AFTER INSERT OR UPDATE ON public.quizzes
  FOR EACH ROW EXECUTE FUNCTION public.handle_quiz_release_notification();

-- Trigger: PDF & Slide allocations released
CREATE OR REPLACE FUNCTION public.handle_pdf_alloc_release_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.release_status = 'released' THEN
    IF TG_OP = 'INSERT' OR OLD.release_status IS DISTINCT FROM 'released' THEN
      PERFORM public.notify_students_for_content(
        NEW.course_id,
        'New PDF Notes: ' || NEW.title,
        'Pages ' || NEW.start_page || '–' || NEW.end_page || ' are now unlocked in your course.',
        'resource',
        '/student/courses/' || NEW.course_id::TEXT,
        'pdf_release:' || NEW.id::TEXT
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_pdf_alloc_release_notify ON public.pdf_page_allocations;
CREATE TRIGGER trg_pdf_alloc_release_notify
  AFTER INSERT OR UPDATE ON public.pdf_page_allocations
  FOR EACH ROW EXECUTE FUNCTION public.handle_pdf_alloc_release_notification();

CREATE OR REPLACE FUNCTION public.handle_slide_alloc_release_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_course_id UUID;
  v_pres_title TEXT;
BEGIN
  IF NEW.release_status = 'released' THEN
    IF TG_OP = 'INSERT' OR OLD.release_status IS DISTINCT FROM 'released' THEN
      SELECT course_id, title INTO v_course_id, v_pres_title
      FROM public.presentations
      WHERE id = NEW.presentation_id;

      IF v_course_id IS NOT NULL THEN
        PERFORM public.notify_students_for_content(
          v_course_id,
          'New PPT Slides: ' || COALESCE(v_pres_title, 'Presentation'),
          'Slides ' || NEW.start_slide || '–' || NEW.end_slide || ' are now unlocked in your course.',
          'resource',
          '/student/courses/' || v_course_id::TEXT,
          'slide_release:' || NEW.id::TEXT
        );
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_slide_alloc_release_notify ON public.presentation_slide_allocations;
CREATE TRIGGER trg_slide_alloc_release_notify
  AFTER INSERT OR UPDATE ON public.presentation_slide_allocations
  FOR EACH ROW EXECUTE FUNCTION public.handle_slide_alloc_release_notification();

-- Trigger: Saturday Special Sessions & Attached Materials notifications
CREATE OR REPLACE FUNCTION public.handle_saturday_special_release_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.release_status = 'released' AND NEW.is_published = true THEN
    IF TG_OP = 'INSERT' OR (OLD.release_status IS DISTINCT FROM 'released' OR OLD.is_published IS DISTINCT FROM true) THEN
      PERFORM public.notify_students_for_content(
        NULL,
        'Saturday Special: ' || NEW.title,
        'New weekend session & learning materials (' || NEW.category || ') are now available.',
        'saturday_special',
        '/student/saturday-special?session=' || NEW.id::TEXT,
        'sat_session:' || NEW.id::TEXT
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_saturday_special_release_notify ON public.saturday_special;
CREATE TRIGGER trg_saturday_special_release_notify
  AFTER INSERT OR UPDATE ON public.saturday_special
  FOR EACH ROW EXECUTE FUNCTION public.handle_saturday_special_release_notification();

CREATE OR REPLACE FUNCTION public.handle_saturday_resource_release_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session RECORD;
BEGIN
  IF NEW.release_status = 'released' AND NEW.is_published = true THEN
    IF TG_OP = 'INSERT' OR (OLD.release_status IS DISTINCT FROM 'released' OR OLD.is_published IS DISTINCT FROM true) THEN
      SELECT id, title, release_status, is_published INTO v_session
      FROM public.saturday_special
      WHERE id = NEW.session_id;

      IF v_session.id IS NOT NULL AND v_session.release_status = 'released' AND v_session.is_published = true THEN
        PERFORM public.notify_students_for_content(
          NULL,
          'Saturday Special Material: ' || NEW.title,
          UPPER(NEW.resource_type) || ' added to "' || v_session.title || '". Click to open or download.',
          'saturday_special',
          '/student/saturday-special?session=' || NEW.session_id::TEXT,
          'sat_resource:' || NEW.id::TEXT
        );
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_saturday_resource_release_notify ON public.saturday_special_resources;
CREATE TRIGGER trg_saturday_resource_release_notify
  AFTER INSERT OR UPDATE ON public.saturday_special_resources
  FOR EACH ROW EXECUTE FUNCTION public.handle_saturday_resource_release_notification();

-- Trigger: Announcements notification
CREATE OR REPLACE FUNCTION public.handle_announcement_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.target_role IS NULL OR NEW.target_role::TEXT = 'student' THEN
    PERFORM public.notify_students_for_content(
      NULL,
      'Announcement: ' || NEW.title,
      LEFT(NEW.content, 120),
      'system',
      '/student/dashboard',
      'announcement:' || NEW.id::TEXT
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_announcement_notify ON public.announcements;
CREATE TRIGGER trg_announcement_notify
  AFTER INSERT ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.handle_announcement_notification();

-- ==============================================================================
-- 7. SERVER-SIDE SCHEDULED PUBLISHING ENGINE (pg_cron + callable RPC recovery)
-- ==============================================================================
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
  -- 1. Promote scheduled quizzes whose start_time has arrived into 'active'
  UPDATE public.quizzes
  SET status = 'active', updated_at = v_now
  WHERE status = 'upcoming'
    AND start_time <= v_now
    AND end_time >= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- Close expired quizzes cleanly
  UPDATE public.quizzes
  SET status = 'closed', updated_at = v_now
  WHERE status IN ('upcoming', 'active')
    AND end_time < v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 2. Promote scheduled Topics (Videos, PPTs, Notes, Docs)
  UPDATE public.topics
  SET release_status = 'released', is_published = true, released_at = v_now, updated_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 3. Promote scheduled PDF page allocations
  UPDATE public.pdf_page_allocations
  SET release_status = 'released', released_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 4. Promote scheduled Presentation slide allocations
  UPDATE public.presentation_slide_allocations
  SET release_status = 'released', released_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 5. Promote scheduled Flashcards & Interview Questions
  UPDATE public.flashcards
  SET release_status = 'released', is_published = true, released_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  UPDATE public.interview_questions
  SET release_status = 'released', is_published = true, released_at = v_now
  WHERE release_status = 'scheduled'
    AND scheduled_release_at IS NOT NULL
    AND scheduled_release_at <= v_now;
  GET DIAGNOSTICS v_step = ROW_COUNT;
  v_count := v_count + v_step;

  -- 6. Promote scheduled Saturday Special Sessions & Resources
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

GRANT EXECUTE ON FUNCTION public.process_scheduled_releases() TO authenticated;

-- Register 1-minute server-side cron job (idempotent unschedule + schedule)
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

-- ==============================================================================
-- 8. QUIZ RLS SECURITY FIXES (prevent early access before scheduled start_time)
-- ==============================================================================
DROP POLICY IF EXISTS "Staff manage quizzes" ON public.quizzes;
DROP POLICY IF EXISTS "Public read quizzes" ON public.quizzes;
DROP POLICY IF EXISTS "Read quizzes authenticated or active" ON public.quizzes;
CREATE POLICY "Read quizzes authenticated or active" ON public.quizzes
  FOR SELECT TO authenticated
  USING (
    public.is_sub_admin_or_admin(auth.uid())
    OR status IN ('active', 'closed', 'upcoming')
  );

DROP POLICY IF EXISTS "Staff write quizzes" ON public.quizzes;
CREATE POLICY "Staff write quizzes" ON public.quizzes
  FOR ALL TO authenticated
  USING (public.is_sub_admin_or_admin(auth.uid()))
  WITH CHECK (public.is_sub_admin_or_admin(auth.uid()));

-- Protect quiz_questions from being read before quiz start_time unless staff
DROP POLICY IF EXISTS "Read quiz questions" ON public.quiz_questions;
DROP POLICY IF EXISTS "Public read quiz questions" ON public.quiz_questions;
DROP POLICY IF EXISTS "Authenticated read quiz questions" ON public.quiz_questions;
DROP POLICY IF EXISTS "Read released quiz questions or Staff" ON public.quiz_questions;
CREATE POLICY "Read released quiz questions or Staff" ON public.quiz_questions
  FOR SELECT TO authenticated
  USING (
    public.is_sub_admin_or_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.quizzes q
      WHERE q.id = quiz_questions.quiz_id
        AND q.start_time <= NOW()
        AND q.status IN ('active', 'closed')
    )
  );

-- ==============================================================================
-- 9. ADDITIONAL PERFORMANCE INDEXES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_topics_course_release_sched
  ON public.topics(course_id, release_status, scheduled_release_at);
CREATE INDEX IF NOT EXISTS idx_quizzes_sched_release
  ON public.quizzes(status, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_flashcards_release
  ON public.flashcards(topic_id, is_published, release_status, scheduled_release_at);
CREATE INDEX IF NOT EXISTS idx_interviews_release
  ON public.interview_questions(course_id, is_published, release_status, scheduled_release_at);
CREATE INDEX IF NOT EXISTS idx_slide_alloc_sched
  ON public.presentation_slide_allocations(release_status, scheduled_release_at);
CREATE INDEX IF NOT EXISTS idx_pdf_alloc_sched
  ON public.pdf_page_allocations(release_status, scheduled_release_at);

-- ==============================================================================
-- 10. ENABLE SUPABASE REALTIME FOR ALL LIVE LMS TABLES
-- ==============================================================================
DO $$
DECLARE
  v_table TEXT;
  v_tables TEXT[] := ARRAY[
    'courses',
    'modules',
    'sub_modules',
    'topics',
    'learning_resources',
    'presentations',
    'presentation_slide_allocations',
    'pdf_page_allocations',
    'quizzes',
    'quiz_questions',
    'quiz_attempts',
    'discussion_posts',
    'discussion_replies',
    'discussion_likes',
    'mentor_requests',
    'mentor_request_replies',
    'notifications',
    'saturday_special',
    'saturday_special_resources',
    'flashcards',
    'interview_questions',
    'announcements',
    'opportunities',
    'student_activities',
    'student_progress',
    'homepage_settings',
    'homepage_courses',
    'projects'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = v_table) THEN
      EXECUTE format('ALTER TABLE public.%I REPLICA IDENTITY FULL;', v_table);
      BEGIN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', v_table);
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END;
    END IF;
  END LOOP;
END $$;
