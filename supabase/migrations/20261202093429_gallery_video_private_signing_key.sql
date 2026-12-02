-- One encrypted, service-only Stream signing key; no media or customer records change.
CREATE TABLE public.gallery_video_signing_key (
 id smallint PRIMARY KEY DEFAULT 1 CHECK(id=1), key_id text,
 jwk_encrypted text, lease_until timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.gallery_video_signing_key ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gallery_video_signing_key FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.gallery_video_signing_key TO service_role;
