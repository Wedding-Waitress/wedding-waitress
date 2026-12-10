// Full-screen lightbox viewer for the dashboard Photo & Video Sharing.
import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight, Download, Share2, Info, Play, Pause } from 'lucide-react';
import type { GalleryItem } from '@/hooks/useEventMediaGallery';
import { downloadSignedUrl, filenameFor } from './galleryFile';
import { useToast } from '@/hooks/use-toast';
import { normaliseGalleryAlbum } from '@/lib/galleryAlbumOptions';
import {GuestbookMessageCardPreview} from './GuestbookMessageCardPreview';
import {createGuestbookMessagePdf,downloadGuestbookMessagePdf} from '@/lib/guestbookMessagePdf';
import {guestbookPdfFilename} from '@/lib/guestbookFilename';

interface Props {
  items: GalleryItem[];      // navigable list (approved only)
  eventName?: string | null;
  eventDate?: string | null;
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  showAlbumInfo?: boolean;
  /** Simplified management view: render legacy/missing albums as Other. */
  normaliseAlbumInfo?: boolean;
  readOnly?: boolean;
}

const fmtDate = (iso: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const GalleryLightbox: React.FC<Props> = ({ items, eventName, eventDate, index, onIndexChange, onClose, showAlbumInfo, normaliseAlbumInfo = false, readOnly = false }) => {
  const [showInfo, setShowInfo] = useState(false);
  const [slideshow,setSlideshow] = useState(false);
  const { toast } = useToast();
  const item = items[index];
  const isWrittenMemory = item?.source_category === 'guestbook_text';
  const [downloading,setDownloading] = useState(false);

  const go = useCallback((delta: number) => {
    if (items.length === 0) return;
    onIndexChange((index + delta + items.length) % items.length);
  }, [index, items.length, onIndexChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [go, onClose]);

  useEffect(() => {
    if (!slideshow || !item || items.length < 2 || item.kind === 'video' || item.kind === 'audio') return;
    const timer=window.setTimeout(()=>go(1),6000);
    return ()=>window.clearTimeout(timer);
  },[slideshow,item?.id,item?.kind,items.length,go]);

  // Prepare only the neighbours, not the whole album, while viewing a photo.
  useEffect(() => {
    if (!item || items.length < 2) return;
    const images = [1, -1].flatMap(delta => {
      const neighbour = items[(index + delta + items.length) % items.length];
      if (neighbour.kind !== 'photo' || !neighbour.signed_url) return [];
      const image = new Image();
      image.decoding = 'async';
      image.src = neighbour.signed_url;
      return [image];
    });
    return () => { images.forEach(image => { image.onload = null; image.onerror = null; }); };
  }, [index, items, item]);

  if (!item) return null;

  const message = {seq:item.guestbook_seq,name:item.uploader_name,message:item.guestbook_message || item.caption || '',at:item.uploaded_at};
  const event = {name:eventName,date:eventDate};
  const download = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      if (isWrittenMemory) await downloadGuestbookMessagePdf(message,event);
      else if (item.signed_url) await downloadSignedUrl(item.signed_url,filenameFor(item,eventName));
    } catch (reason) {
      toast({title:'Could not download',description:reason instanceof Error?reason.message:'Please try again.',variant:'destructive'});
    } finally {setDownloading(false)}
  };
  const share = async () => {
    if (readOnly) return;
    if (isWrittenMemory) {
      try {
        const pdf = await createGuestbookMessagePdf(message,event);
        const file = new File([pdf.output('blob')],guestbookPdfFilename(message.seq,event.name,event.date),{type:'application/pdf'});
        if(navigator.canShare?.({files:[file]})) await navigator.share({files:[file],title:'Digital Guestbook Message'});
        else await download();
      } catch { /* user cancelled or sharing unavailable */ }
      return;
    }
    const url = item.signed_url;
    if (!url) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: item.uploader_name || 'Guest upload', url });
      } else {
        await navigator.clipboard.writeText(url);
        toast({ title: 'Link copied', description: 'Temporary secure link copied to clipboard.' });
      }
    } catch {
      /* user cancelled */
    }
  };

  const typeBadge = isWrittenMemory ? 'Digital Guestbook Message' : item.is_photo_booth_strip
    ? 'Photo Booth Strip'
    : item.is_photo_booth
      ? 'Photo Booth'
      : item.is_guestbook
        ? 'Guestbook'
        : item.kind === 'video' ? 'Video' : item.kind === 'audio' ? 'Voice' : 'Photo';


  // Image is sized against the full viewport minus a small safety gap.
  const mediaStyle: React.CSSProperties = {
    maxHeight: '100dvh',
    maxWidth: '100vw',
  };

  return createPortal(
    <div data-gallery-lightbox className="fixed inset-0 z-[100] bg-black" onClick={onClose}>
      <span data-viewer-counter className="absolute top-3 left-4 z-20 text-white text-lg sm:text-xl font-semibold tracking-wide tabular-nums drop-shadow">{index+1} / {items.length}</span>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute top-3 right-3 z-20 h-14 w-14 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60 text-white"><X className="h-8 w-8" /></button>
      <div data-viewer-actions className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex flex-col items-start gap-3" onClick={e=>e.stopPropagation()}>
        {[
          {label:slideshow?'Pause Slideshow':'Play Slideshow',icon:slideshow?<Pause className="h-[21px] w-[21px]"/>:<Play className="h-[21px] w-[21px]"/>,onClick:()=>setSlideshow(value=>!value),show:true},
          {label:'Share',icon:<Share2 className="h-[21px] w-[21px]"/>,onClick:share,show:!readOnly && !!item.signed_url},
          {label:'Download',icon:<Download className="h-[21px] w-[21px]"/>,onClick:download,show:!!item.signed_url || isWrittenMemory},
          {label:'Info',icon:<Info className="h-[21px] w-[21px]"/>,onClick:()=>setShowInfo(value=>!value),show:true},
        ].filter(action=>action.show).map(action=><div key={action.label} className="relative group flex items-center">
          <button type="button" aria-label={action.label} disabled={action.label==='Download' && downloading} onClick={action.onClick} className="h-12 w-12 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60 text-white">{action.icon}</button>
          <span className="pointer-events-none absolute left-full ml-2 whitespace-nowrap rounded-md border border-white bg-transparent px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">{action.label}</span>
        </div>)}
      </div>

      {isWrittenMemory && <div className="absolute top-16 left-12 right-12 z-20 text-center text-white pointer-events-none">
        <h2 className="text-xl sm:text-2xl font-semibold" style={{fontFamily:'"Wedding Waitress Playfair","Playfair Display",Georgia,serif'}}>Digital Guestbook Message</h2>
        <p className="text-xs sm:text-sm mt-1">Manage and download messages in Digital Guestbook.</p>
      </div>}
      {/* Stage — image fills the viewport minus a small safety gap */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex items-center justify-center" onClick={e => e.stopPropagation()}>
          {isWrittenMemory ? <div data-written-memory-stage style={{width:'min(calc(100vw - 24px), calc((100dvh - 200px) * 2 / 3))',maxHeight:'calc(100dvh - 200px)',overflowY:'auto',marginTop:56}}>
            <GuestbookMessageCardPreview message={message} event={event} />
          </div> : item.kind === 'photo' ? (
            <img
              src={item.signed_url}
              alt={item.caption || item.uploader_name || 'Guest upload'}
              style={mediaStyle}
              className="w-auto h-auto object-contain"
            />
          ) : item.kind === 'audio' ? (
            <div className="bg-white rounded-2xl p-6 w-[min(90vw,420px)]">
              <audio key={item.id} src={item.signed_url} onEnded={()=>{if(slideshow)go(1)}} controls autoPlay className="w-full" />
            </div>
          ) : (
            <video
              key={item.id}
              src={item.signed_url}
              controls={!slideshow}
              muted={slideshow}
              onEnded={()=>{if(slideshow)go(1)}}
              autoPlay
              playsInline
              style={mediaStyle}
              className="w-auto h-auto object-contain bg-black"
            />
          )}
        </div>


      </div>

      {items.length>1 && <div data-viewer-navigation className="absolute inset-x-0 bottom-6 z-20 flex justify-center gap-5" onClick={e=>e.stopPropagation()}>
        <button type="button" aria-label="Previous" onClick={()=>go(-1)} className="h-14 w-14 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60 text-white"><ChevronLeft className="h-7 w-7"/></button>
        <button type="button" aria-label="Next" onClick={()=>go(1)} className="h-14 w-14 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60 text-white"><ChevronRight className="h-7 w-7"/></button>
      </div>}
      {/* Bottom caption + info */}
      <div className="absolute bottom-0 inset-x-0 z-10 px-5 pb-20 sm:pb-24 pt-10 text-center text-white bg-gradient-to-t from-black/70 to-transparent pointer-events-none [&_*]:pointer-events-auto" onClick={e => e.stopPropagation()}>

        <div className="text-sm">
          {!isWrittenMemory && item.caption ? <p className="text-sm mb-1.5 text-white/90">{item.caption}</p> : null}
          <p data-viewer-shared-by className="text-base">Shared by {item.uploader_name?.trim() || 'A guest'}</p>
        </div>
        {showInfo && (
          <div className="mt-3 mx-auto max-w-md rounded-xl bg-white/10 backdrop-blur-sm p-4 text-left text-sm space-y-1.5">
            <div className="flex justify-between gap-4"><span className="text-white/60">Uploader</span><span className="text-white text-right">{item.uploader_name || 'Anonymous guest'}</span></div>
            <div className="flex justify-between gap-4"><span className="text-white/60">Uploaded</span><span className="text-white text-right">{fmtDate(item.uploaded_at)}</span></div>
            {showAlbumInfo ? (
              <div className="flex justify-between gap-4"><span className="text-white/60">Album</span><span className="text-white text-right">{normaliseAlbumInfo ? normaliseGalleryAlbum(item.album) : (item.album || 'No album')}</span></div>
            ) : null}
            <div className="flex justify-between gap-4"><span className="text-white/60">Type</span>
              <span className="text-right">
                <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded bg-white/20 text-white">{typeBadge}</span>
              </span>
            </div>
            {item.guestbook_message && (
              <div className="pt-1 text-white/80 italic">“{item.guestbook_message}”</div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default GalleryLightbox;
