-- Gallery deletion belongs only to the primary event owner or the verified platform owner.
-- No guest name, uploader token or account-team membership confers this permission.
BEGIN;
CREATE OR REPLACE FUNCTION private.can_delete_event_media(p_event uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='pg_catalog','public','private','auth' AS $fn$
DECLARE actor uuid:=auth.uid();
BEGIN
 IF actor IS NULL OR NOT EXISTS(SELECT 1 FROM auth.users u WHERE u.id=actor AND u.deleted_at IS NULL AND NOT coalesce(u.is_anonymous,false))
 OR NOT EXISTS(SELECT 1 FROM public.events e WHERE e.id=p_event) THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.events e JOIN public.account_members m ON m.account_owner_id=e.user_id AND m.member_user_id=e.user_id
   JOIN auth.sessions s ON s.user_id=e.user_id AND s.id::text=auth.jwt()->>'session_id'
   WHERE e.id=p_event AND e.user_id=actor AND m.role='master' AND m.accepted_at IS NOT NULL AND m.access_disabled_at IS NULL
   AND (s.not_after IS NULL OR s.not_after>now()))
 AND NOT private.account_planning_blocked(actor) AND NOT private.admin_deleted_planning_blocked(actor)
 AND NOT private.closed_account_planning_blocked(actor) AND NOT private.customer_entitlement_blocked(actor) THEN RETURN true; END IF;
 IF private.is_platform_owner(actor) IS DISTINCT FROM true THEN RETURN false; END IF;
 BEGIN PERFORM private.require_recent_admin_verification(); RETURN true;
 EXCEPTION WHEN insufficient_privilege THEN RETURN false; END;
END $fn$;
REVOKE ALL ON FUNCTION private.can_delete_event_media(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.can_delete_event_media(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.event_media_delete_permission(_event_id uuid DEFAULT NULL,_gallery_token text DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='pg_catalog','public','private','auth' AS $fn$
DECLARE target uuid:=_event_id;
BEGIN
 IF auth.uid() IS NULL THEN RETURN false; END IF;
 IF _gallery_token IS NOT NULL THEN
  IF length(_gallery_token)>256 THEN RETURN false; END IF;
  SELECT g.event_id INTO target FROM public.event_media_upload_tokens t JOIN public.event_media_galleries g ON g.id=t.gallery_id
  WHERE t.token=_gallery_token AND (t.expires_at IS NULL OR t.expires_at>now()) LIMIT 1;
  IF target IS NULL OR (_event_id IS NOT NULL AND target<>_event_id) THEN RETURN false; END IF;
 END IF;
 RETURN coalesce(private.can_delete_event_media(target),false);
END $fn$;
REVOKE ALL ON FUNCTION public.event_media_delete_permission(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.event_media_delete_permission(uuid,text) TO anon,authenticated;

-- Restrictive policies also cover old permissive team and owner ALL policies.
CREATE POLICY "Primary owner or verified admin required for media deletion" ON public.event_media_items AS RESTRICTIVE FOR DELETE TO anon,authenticated USING(private.can_delete_event_media(event_id));
CREATE POLICY "Verified media deletion grant" ON public.event_media_items FOR DELETE TO authenticated USING(private.can_delete_event_media(event_id));
CREATE POLICY "Primary owner or verified admin required for guestbook deletion" ON public.event_guestbook_messages AS RESTRICTIVE FOR DELETE TO anon,authenticated USING(private.can_delete_event_media(event_id));
CREATE POLICY "Verified guestbook deletion grant" ON public.event_guestbook_messages FOR DELETE TO authenticated USING(private.can_delete_event_media(event_id));
CREATE OR REPLACE FUNCTION private.can_delete_event_media_storage(p_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='pg_catalog','public','private' AS $fn$
 SELECT EXISTS(SELECT 1 FROM public.event_media_items i WHERE i.storage_path=p_path AND split_part(i.storage_path,'/',1)=i.event_id::text AND private.can_delete_event_media(i.event_id));
$fn$;
REVOKE ALL ON FUNCTION private.can_delete_event_media_storage(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.can_delete_event_media_storage(text) TO authenticated;
CREATE POLICY "Primary owner or verified admin required for event-media storage deletion" ON storage.objects AS RESTRICTIVE FOR DELETE TO anon,authenticated
 USING(bucket_id<>'event-media' OR private.can_delete_event_media_storage(storage.objects.name));
CREATE POLICY "Verified event-media storage deletion grant" ON storage.objects FOR DELETE TO authenticated
 USING(bucket_id='event-media' AND private.can_delete_event_media_storage(storage.objects.name));

-- SECURITY DEFINER RPCs bypass RLS, so enforce the same rule at the row boundary.
-- Trusted service-role retention/failed-upload cleanup remains operational.
CREATE OR REPLACE FUNCTION private.guard_event_media_deletion()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='pg_catalog','public','private','auth' AS $fn$
DECLARE target uuid := (to_jsonb(OLD)->>CASE WHEN TG_TABLE_NAME='events' THEN 'id' ELSE 'event_id' END)::uuid;
BEGIN
 IF auth.jwt()->>'role'='service_role' THEN RETURN OLD; END IF;
 -- Parent event deletion was checked before its row disappeared.
 IF TG_TABLE_NAME<>'events' AND pg_trigger_depth()>1 AND NOT EXISTS(SELECT 1 FROM public.events WHERE id=target) THEN RETURN OLD; END IF;
 IF TG_TABLE_NAME='events' AND NOT EXISTS(SELECT 1 FROM public.event_media_items WHERE event_id=OLD.id) AND NOT EXISTS(SELECT 1 FROM public.event_guestbook_messages WHERE event_id=OLD.id) THEN RETURN OLD; END IF;
 IF NOT private.can_delete_event_media(target) THEN
  RAISE EXCEPTION 'Only the primary event owner or verified platform administrator may delete event media' USING ERRCODE='42501'; END IF;
 RETURN OLD;
END $fn$;
CREATE TRIGGER enforce_event_media_deletion BEFORE DELETE ON public.event_media_items FOR EACH ROW EXECUTE FUNCTION private.guard_event_media_deletion();
CREATE TRIGGER enforce_guestbook_message_deletion BEFORE DELETE ON public.event_guestbook_messages FOR EACH ROW EXECUTE FUNCTION private.guard_event_media_deletion();
CREATE TRIGGER enforce_event_media_cascade_deletion BEFORE DELETE ON public.events FOR EACH ROW
 WHEN (pg_trigger_depth()=0) EXECUTE FUNCTION private.guard_event_media_deletion();

-- A team member cannot move a record/path to their own event before deleting it.
CREATE OR REPLACE FUNCTION private.guard_event_media_identity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='pg_catalog','public','private','auth' AS $fn$
BEGIN
 IF auth.jwt()->>'role'='service_role' THEN RETURN NEW; END IF;
 IF TG_OP='INSERT' THEN
  IF TG_TABLE_NAME='event_media_items' AND (split_part(to_jsonb(NEW)->>'storage_path','/',1) IS DISTINCT FROM NEW.event_id::text) THEN RAISE EXCEPTION 'Media storage path must belong to its event' USING ERRCODE='42501'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.event_media_galleries g WHERE g.id=NEW.gallery_id AND g.event_id=NEW.event_id) THEN RAISE EXCEPTION 'Media gallery must belong to its event' USING ERRCODE='42501'; END IF;
  RETURN NEW;
 END IF;
 IF TG_TABLE_NAME='events' THEN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN RAISE EXCEPTION 'Event account ownership cannot be changed here' USING ERRCODE='42501'; END IF;
 ELSIF (to_jsonb(NEW)->'event_id') IS DISTINCT FROM (to_jsonb(OLD)->'event_id')
 OR (to_jsonb(NEW)->'gallery_id') IS DISTINCT FROM (to_jsonb(OLD)->'gallery_id')
 OR (to_jsonb(NEW)->'storage_path') IS DISTINCT FROM (to_jsonb(OLD)->'storage_path') THEN
  RAISE EXCEPTION 'Media event and storage identity cannot be changed here' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $fn$;
CREATE TRIGGER validate_media_deletion_identity BEFORE INSERT ON public.event_media_items FOR EACH ROW EXECUTE FUNCTION private.guard_event_media_identity();
CREATE TRIGGER validate_guestbook_deletion_identity BEFORE INSERT ON public.event_guestbook_messages FOR EACH ROW EXECUTE FUNCTION private.guard_event_media_identity();
CREATE TRIGGER protect_media_deletion_identity BEFORE UPDATE ON public.event_media_items FOR EACH ROW EXECUTE FUNCTION private.guard_event_media_identity();
CREATE TRIGGER protect_guestbook_deletion_identity BEFORE UPDATE ON public.event_guestbook_messages FOR EACH ROW EXECUTE FUNCTION private.guard_event_media_identity();
CREATE TRIGGER protect_event_deletion_identity BEFORE UPDATE OF user_id ON public.events FOR EACH ROW EXECUTE FUNCTION private.guard_event_media_identity();

CREATE OR REPLACE FUNCTION public.delete_event_media_items(_item_ids uuid[])
RETURNS TABLE(id uuid,storage_path text,event_id uuid) LANGUAGE plpgsql SECURITY DEFINER SET search_path='pg_catalog','public','private','auth' AS $fn$
BEGIN
 IF auth.uid() IS NULL OR coalesce(array_length(_item_ids,1),0)=0 OR array_length(_item_ids,1)>500 THEN
  RAISE EXCEPTION 'Authenticated deletion request required' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.event_media_items i WHERE i.id=ANY(_item_ids) FOR UPDATE;
 IF EXISTS(SELECT 1 FROM public.event_media_items i WHERE i.id=ANY(_item_ids) AND (NOT private.can_delete_event_media(i.event_id) OR split_part(i.storage_path,'/',1) IS DISTINCT FROM i.event_id::text)) THEN
  RAISE EXCEPTION 'Media deletion is not authorised for this event' USING ERRCODE='42501'; END IF;
 RETURN QUERY DELETE FROM public.event_media_items i WHERE i.id=ANY(_item_ids) AND private.can_delete_event_media(i.event_id)
  AND coalesce(i.source_category,'guest_upload') IN ('guest_upload','photo_booth','guestbook_recording','video_wishes') RETURNING i.id,i.storage_path,i.event_id;
END $fn$;
REVOKE ALL ON FUNCTION public.delete_event_media_items(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.delete_event_media_items(uuid[]) TO authenticated;

-- Retain legacy signatures, but upload/delete tokens are no longer authority.
CREATE OR REPLACE FUNCTION public.delete_event_guestbook_text(_token text,_id uuid,_delete_token text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='pg_catalog','public','private','auth' AS $fn$
DECLARE target uuid;
BEGIN
 SELECT m.event_id INTO target FROM public.event_guestbook_messages m JOIN public.event_media_upload_tokens t ON t.gallery_id=m.gallery_id WHERE m.id=_id AND t.token=_token;
 IF NOT coalesce(private.can_delete_event_media(target),false) THEN RAISE EXCEPTION 'Guestbook deletion is not authorised' USING ERRCODE='42501'; END IF;
 DELETE FROM public.event_guestbook_messages WHERE id=_id; RETURN FOUND;
END $fn$;
CREATE OR REPLACE FUNCTION public.consume_guestbook_media_delete(_token text,_item_id uuid,_delete_token text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='pg_catalog','public','private','auth' AS $fn$
DECLARE target uuid; path text;
BEGIN
 SELECT i.event_id INTO target FROM public.event_media_items i JOIN public.event_media_upload_tokens t ON t.gallery_id=i.gallery_id WHERE i.id=_item_id AND t.token=_token AND i.source_category='guestbook_recording';
 IF NOT coalesce(private.can_delete_event_media(target),false) THEN RAISE EXCEPTION 'Guestbook deletion is not authorised' USING ERRCODE='42501'; END IF;
 DELETE FROM public.event_media_items WHERE id=_item_id AND event_id=target RETURNING storage_path INTO path; RETURN path;
END $fn$;
REVOKE ALL ON FUNCTION public.delete_event_guestbook_text(text,uuid,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.consume_guestbook_media_delete(text,uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.delete_event_guestbook_text(text,uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.consume_guestbook_media_delete(text,uuid,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.delete_event_guestbook_text(_token text,_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path='pg_catalog','public' AS $fn$
 SELECT public.delete_event_guestbook_text(_token,_id,NULL);
$fn$;
REVOKE ALL ON FUNCTION public.delete_event_guestbook_text(text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.delete_event_guestbook_text(text,uuid) TO authenticated;
REVOKE ALL ON FUNCTION private.guard_event_media_deletion() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.guard_event_media_identity() FROM PUBLIC;
COMMIT;
