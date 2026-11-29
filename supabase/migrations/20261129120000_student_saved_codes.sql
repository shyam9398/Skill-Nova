-- ==============================================================================
-- SKILLNOVA PLATFORM: STUDENT SAVED PYTHON CODES MIGRATION
-- Dedicated table for students to save, load, rename, update, and delete
-- personal Python Code Lab programs with strict owner-only RLS.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.student_saved_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
    code TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_saved_codes_student_updated
    ON public.student_saved_codes(student_id, updated_at DESC);

ALTER TABLE public.student_saved_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own saved codes" ON public.student_saved_codes;
CREATE POLICY "Students view own saved codes"
    ON public.student_saved_codes
    FOR SELECT
    TO authenticated
    USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Students insert own saved codes" ON public.student_saved_codes;
CREATE POLICY "Students insert own saved codes"
    ON public.student_saved_codes
    FOR INSERT
    TO authenticated
    WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "Students update own saved codes" ON public.student_saved_codes;
CREATE POLICY "Students update own saved codes"
    ON public.student_saved_codes
    FOR UPDATE
    TO authenticated
    USING (student_id = auth.uid())
    WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "Students delete own saved codes" ON public.student_saved_codes;
CREATE POLICY "Students delete own saved codes"
    ON public.student_saved_codes
    FOR DELETE
    TO authenticated
    USING (student_id = auth.uid());
