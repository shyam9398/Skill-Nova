-- Add release_mode and published_at metadata to topics table
ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS release_mode TEXT DEFAULT 'immediate';
ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

-- Backfill published_at from released_at if available
UPDATE public.topics
SET published_at = released_at
WHERE published_at IS NULL AND released_at IS NOT NULL;

-- Backfill release_mode based on release_status
UPDATE public.topics
SET release_mode = CASE
  WHEN release_status = 'scheduled' THEN 'scheduled'
  ELSE 'immediate'
END
WHERE release_mode IS NULL OR release_mode = '';
