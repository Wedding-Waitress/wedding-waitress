import React,{useRef,useState} from 'react';
import {Images} from 'lucide-react';
import {Switch} from '@/components/ui/switch';
import {useToast} from '@/hooks/use-toast';
import {buildGalleryGuestAppUrl} from '@/lib/urlUtils';
import {GalleryBrandingCard} from './GalleryBrandingCard';
import {GalleryViewAccessCard} from './GalleryViewAccessCard';
import type {GalleryMeta,GalleryBrandingSettings} from '@/hooks/useEventMediaGallery';
export function GalleryViewManagementSection({eventId,meta,onSave,onToggle,children}:{eventId:string;meta:GalleryMeta;onSave:(settings:GalleryBrandingSettings)=>Promise<void>;onToggle:(enabled:boolean)=>Promise<void>;children?:React.ReactNode}){
 const {toast}=useToast();const lock=useRef(false);const [busy,setBusy]=useState(false);
 const toggle=async(enabled:boolean)=>{if(lock.current)return;lock.current=true;setBusy(true);try{await onToggle(enabled)}catch(error){toast({title:'Could not update',description:error instanceof Error?error.message:'Please try again.',variant:'destructive'})}finally{lock.current=false;setBusy(false)}};
 return <section data-gallery-view-management aria-labelledby="gallery-view-management-title" className="space-y-4">
  <div data-gallery-management-header className="flex flex-wrap items-center justify-between gap-4">
   <div><h2 id="gallery-view-management-title" className="text-2xl font-semibold flex items-center gap-2"><Images size={22} strokeWidth={1.8}/>Photo &amp; Video Gallery View</h2><p className="text-sm mt-1">These appearance settings are shared across your guest facing gallery experiences.</p></div>
   <label data-gallery-view-toggle-card data-enabled={meta.gallery_view_enabled?'true':'false'} className="flex items-center gap-3 text-sm">Guest Gallery View <span>{meta.gallery_view_enabled?'On':'Off'}</span><Switch aria-label="Photo & Video Gallery View" checked={!!meta.gallery_view_enabled} disabled={busy} onCheckedChange={value=>void toggle(value)}/></label>
  </div>
  <div data-gallery-management-grid data-expanded-overview={children?true:undefined} className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
   <GalleryViewAccessCard meta={meta} guestUrl={buildGalleryGuestAppUrl(meta.primary_token)} appearance="espresso-glass"/>
   <div className="h-full [&>*]:h-full"><GalleryBrandingCard eventId={eventId} meta={meta} onSave={onSave} appearance="espresso-glass"/></div>
   {children}
  </div>
 </section>
}
