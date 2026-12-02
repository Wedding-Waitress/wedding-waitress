-- Owner requested a larger per-video allowance after an 822 MB, sub-five-minute
-- phone video hit the old 600 MB cap. Keep duration/count/total storage limits.
ALTER TABLE public.event_media_limits
  ALTER COLUMN max_video_bytes SET DEFAULT 2147483648;

-- Match the existing administrative backfill pattern for expired accounts.
DO $$
DECLARE previous_role text := current_setting('request.jwt.claim.role', true);
BEGIN
  PERFORM set_config('request.jwt.claim.role', 'service_role', true);
  UPDATE public.event_media_limits
  SET max_video_bytes = 2147483648, updated_at = now()
  WHERE max_video_bytes = 629145600;
  PERFORM set_config('request.jwt.claim.role', coalesce(previous_role, ''), true);
END $$;

-- Never lower a bucket limit or remove privacy/MIME restrictions.
UPDATE storage.buckets
SET file_size_limit = 2147483648
WHERE id = 'event-media' AND file_size_limit IS NOT NULL
  AND file_size_limit < 2147483648;
