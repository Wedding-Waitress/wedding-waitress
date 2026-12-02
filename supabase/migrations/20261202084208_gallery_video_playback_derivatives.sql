-- Derived viewing copies only. Originals, media rows and event limits remain untouched.
CREATE TABLE public.gallery_video_playback (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 item_id uuid UNIQUE REFERENCES public.event_media_items(id) ON DELETE SET NULL,
 processor_id text, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','ready','error')),
 stream_host text, signed_access text, access_expires_at timestamptz,
 lease_until timestamptz, next_attempt_at timestamptz, attempts integer NOT NULL DEFAULT 0,
 last_error text, updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.gallery_video_playback ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gallery_video_playback FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery_video_playback TO service_role;
COMMENT ON TABLE public.gallery_video_playback IS 'Private gallery viewing-copy processor state. Originals are never replaced.';

CREATE INDEX gallery_video_playback_cleanup ON public.gallery_video_playback(id) WHERE item_id IS NULL;
