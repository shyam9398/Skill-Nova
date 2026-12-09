-- Add optional code snippet and language columns to quiz_questions
ALTER TABLE public.quiz_questions
  ADD COLUMN IF NOT EXISTS code_snippet TEXT,
  ADD COLUMN IF NOT EXISTS code_language TEXT;
