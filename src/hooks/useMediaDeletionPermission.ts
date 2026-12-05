import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

/** The gallery token selects an event; only the server can grant deletion. */
export function useMediaDeletionPermission(eventId?: string | null, galleryToken?: string | null) {
  const key = (eventId || '') + ':' + (galleryToken || '');
  const [grant, setGrant] = useState<{key:string; allowed:boolean}>({key:'',allowed:false});
  const sequence = useRef(0);
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const revoke = () => { ++sequence.current; setGrant({key,allowed:false}); };
    const check = async () => {
      const request = ++sequence.current;
      try {
        const {data:identity,error:identityError} = await supabase.auth.getUser();
        if (!active || request !== sequence.current) return;
        if (identityError || !identity.user || identity.user.is_anonymous || (!eventId && !galleryToken)) { revoke(); return; }
        const {data,error} = await supabase.rpc('event_media_delete_permission' as never, { _event_id:eventId || null, _gallery_token:galleryToken || null } as never);
        if (active && request === sequence.current) setGrant({key,allowed:!error && data === true});
      } catch { if(active && request === sequence.current) revoke(); }
    };
    const refresh = () => { revoke(); if(timer)clearTimeout(timer); timer=setTimeout(()=>void check(),0); };
    refresh();
    const {data:subscription} = supabase.auth.onAuthStateChange((_event,session)=>{revoke();if(session) {if(timer)clearTimeout(timer);timer=setTimeout(()=>void check(),0);}});
    const visible = () => {if(document.visibilityState==='visible')refresh();};
    const interval=setInterval(()=>void check(),15000);
    document.addEventListener('visibilitychange',visible);
    window.addEventListener('ww-admin-verification-expired',revoke);
    return()=>{active=false;++sequence.current;if(timer)clearTimeout(timer);clearInterval(interval);subscription.subscription.unsubscribe();document.removeEventListener('visibilitychange',visible);window.removeEventListener('ww-admin-verification-expired',revoke);};
  },[eventId,galleryToken,key]);
  return grant.key===key && grant.allowed;
}
