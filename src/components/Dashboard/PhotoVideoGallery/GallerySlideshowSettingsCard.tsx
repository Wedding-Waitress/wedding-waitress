// Live Slideshow settings — stored per event on event_media_galleries.
import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/enhanced-button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings2, LoaderCircle, Check, Save, CirclePlay } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { GalleryMeta } from '@/hooks/useEventMediaGallery';
import { MANAGEABLE_GALLERY_ALBUMS, normaliseGalleryAlbum } from '@/lib/galleryAlbumOptions';
import { GallerySlideshowAccessCard } from './GallerySlideshowAccessCard';
import { GallerySlideshowStepsCard } from './GallerySlideshowStepsCard';
import { cn } from '@/lib/utils';
import managementStyles from './photoVideoSharingManagement.module.css';
import {
  slideshowSettingsFromRow,
  automaticSharedMemorySettings,
  SLIDE_DURATION_OPTIONS,
  type SlideshowSettings,
} from '@/lib/slideshowSettings';

interface Props {
  meta: GalleryMeta;
  value: SlideshowSettings;
  onChange: (s: SlideshowSettings) => void;
  onSave: (s: SlideshowSettings) => Promise<void>;
  appearance?: 'default' | 'espresso-glass';
  readOnly?: boolean;
  automaticInclusion?: boolean;
}

const SETTINGS_ROW_GRID_CLASS = 'grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 min-[1440px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.78fr)]';

export const GallerySlideshowSettingsCard: React.FC<Props> = ({ meta, value, onChange, onSave, appearance = 'default', readOnly = false, automaticInclusion = false }) => {
  const isGlass = appearance === 'espresso-glass';
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [saveError,setSaveError] = useState<string|null>(null);
  const [confirmedKey,setConfirmedKey] = useState<string|null>(null);
  const pending = useRef<{value:SlideshowSettings;persist:Props['onSave']}|null>(null);
  const worker = useRef(false);
  const mounted = useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
  const settingKey=(settings:SlideshowSettings)=>JSON.stringify({...settings,albums:[...settings.albums].sort()});
  const autoSave = automaticInclusion && !readOnly;
  const persistAutomatically = async (next:SlideshowSettings) => {
    pending.current={value:next,persist:onSave};
    if(worker.current)return;
    worker.current=true;
    if(mounted.current)setSaving(true);
    while(pending.current){
      const job=pending.current;pending.current=null;
      if(mounted.current)setSaveError(null);
      try {await job.persist(job.value);if(mounted.current)setConfirmedKey(settingKey(job.value))}
      catch(reason){const message=reason instanceof Error?reason.message:'Please try again.';if(mounted.current)setSaveError(message);toast({title:'Could not save slideshow settings',description:message,variant:'destructive'})}
    }
    worker.current=false;
    if(mounted.current)setSaving(false);
  };
  const saved = useMemo(() => automaticInclusion ? automaticSharedMemorySettings(slideshowSettingsFromRow(meta)) : slideshowSettingsFromRow(meta), [meta, automaticInclusion]);

  const dirty = useMemo(
    () => JSON.stringify({ ...value, albums: [...value.albums].sort() }) !== JSON.stringify({ ...saved, albums: [...saved.albums].sort() }),
    [value, saved],
  );

  const set = <K extends keyof SlideshowSettings>(k: K, v: SlideshowSettings[K]) => {
    if(readOnly)return;
    const next={...value,[k]:v};onChange(next);
    if(autoSave)void persistAutomatically(next);
  };

  const toggleKind = (kind: 'include_photos' | 'include_videos', next: boolean) => {
    const other = kind === 'include_photos' ? value.include_videos : value.include_photos;
    if (!next && !other) {
      toast({ title: 'At least one media type must stay on', description: 'Keep photos or videos enabled.', variant: 'destructive' });
      return;
    }
    set(kind, next);
  };

  const toggleAlbum = (album: string) => {
    const has = value.albums.some(a => normaliseGalleryAlbum(a) === album);
    set('albums', has ? value.albums.filter(a => normaliseGalleryAlbum(a) !== album) : [...value.albums, album]);
  };

  const save = async () => {
    if(readOnly)return;
    setSaving(true);
    try {
      await onSave(value);
      toast({ title: 'Slideshow settings saved' });
    } catch (e: any) {
      toast({ title: 'Could not save settings', description: e?.message || 'Please try again.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className={cn('p-5 sm:p-6 space-y-6 overflow-hidden', isGlass && managementStyles.glassCard, isGlass && managementStyles.slideshowWorkspace)} data-appearance={isGlass ? appearance : undefined}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className={cn('text-xl font-bold flex items-center gap-2', isGlass && managementStyles.galleryViewHeading)} style={isGlass ? undefined : { color: '#000000' }}>
            <Settings2 size={22} strokeWidth={1.8} className={cn('text-[#967A59] shrink-0', isGlass && managementStyles.galleryWarmIcon)} /> Slideshow Settings
          </h2>
          <p className={cn('text-sm mt-1 break-words', isGlass && managementStyles.gallerySecondaryText, isGlass && managementStyles.sharingHeadingDescription)} style={isGlass ? undefined : { color: '#1a1a1a' }}>
            {automaticInclusion ? 'Photos, videos, audio messages, Digital Guestbook messages and Digital Photo Booth captures are included automatically. Adjust playback below; changes save automatically. Colours and logo come from Branding & Theme.' : 'Choose what appears on screen and how it plays. Colours and logo come from your Branding & Theme settings.'}
          </p>
        </div>
        <span role="status" aria-live="polite" className={`text-xs font-medium px-2.5 py-1 rounded-full shrink-0 ${dirty ? 'bg-amber-100 text-amber-800' : managementStyles.slideshowSavedBadge}`}>
          {readOnly ? 'Read-only saved settings' : saving ? 'Saving…' : saveError ? 'Changes not saved' : dirty && confirmedKey!==settingKey(value) ? 'Unsaved changes' : 'All changes saved'}
        </span>
      </div>

      {autoSave && saveError && <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-700"><span>{saveError}</span><Button type="button" variant="outline" onClick={()=>void persistAutomatically(value)} disabled={saving}>Retry saving</Button></div>}
      <div
        className={SETTINGS_ROW_GRID_CLASS}
        data-slideshow-primary-grid
      >
        {readOnly?<div className={cn('rounded-xl border border-border p-4',isGlass&&managementStyles.galleryViewInsetPanel)} data-slideshow-workspace-card="access"><h2 className="text-xl font-bold">Live Slideshow Access</h2><p className="text-sm mt-2">Private customer access links, QR codes and launch controls are not exposed in this read-only preview.</p></div>:<GallerySlideshowAccessCard meta={meta} appearance={appearance} embedded />}
        <GallerySlideshowStepsCard appearance={appearance} embedded automaticInclusion={automaticInclusion} />

        <div className={cn('rounded-xl border border-border p-4 space-y-4', isGlass && managementStyles.galleryViewInsetPanel)} data-slideshow-workspace-card="playback">
          <h2 className={cn('text-xl font-bold flex items-center gap-2', isGlass && managementStyles.galleryViewHeading)} style={isGlass ? undefined : { color: '#000000' }}>
            <CirclePlay size={22} strokeWidth={1.8} className={cn('text-[#967A59] shrink-0', isGlass && managementStyles.galleryWarmIcon)} /> Playback
          </h2>
          <div className="space-y-3" data-slideshow-playback-controls>
            <div>
              <Label className="text-xs uppercase tracking-wide text-[#6E6E73]">Display order</Label>
              <Select disabled={readOnly} value={value.order} onValueChange={(v) => set('order', v as SlideshowSettings['order'])}>
                <SelectTrigger aria-label="Display order" className={cn('h-11 mt-1.5', isGlass && managementStyles.galleryControl)}><SelectValue /></SelectTrigger>
                <SelectContent className={cn(isGlass && managementStyles.gallerySelectContent)}>
                  <SelectItem value="newest" className={cn(isGlass && managementStyles.gallerySelectItem)}>Newest First</SelectItem>
                  <SelectItem value="oldest" className={cn(isGlass && managementStyles.gallerySelectItem)}>Oldest First</SelectItem>
                  <SelectItem value="shuffle" className={cn(isGlass && managementStyles.gallerySelectItem)}>Shuffle</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wide text-[#6E6E73]">Slide duration</Label>
              <Select disabled={readOnly} value={String(value.slide_duration_sec)} onValueChange={(v) => set('slide_duration_sec', Number(v))}>
                <SelectTrigger aria-label="Slide duration" className={cn('h-11 mt-1.5', isGlass && managementStyles.galleryControl)}><SelectValue /></SelectTrigger>
                <SelectContent className={cn(isGlass && managementStyles.gallerySelectContent)}>
                  {SLIDE_DURATION_OPTIONS.map(s => (
                    <SelectItem key={s} value={String(s)} className={cn(isGlass && managementStyles.gallerySelectItem)}>{s} seconds</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wide text-[#6E6E73]">Transition</Label>
              <Select disabled={readOnly} value={value.transition} onValueChange={(v) => set('transition', v as SlideshowSettings['transition'])}>
                <SelectTrigger aria-label="Transition" className={cn('h-11 mt-1.5', isGlass && managementStyles.galleryControl)}><SelectValue /></SelectTrigger>
                <SelectContent className={cn(isGlass && managementStyles.gallerySelectContent)}>
                  <SelectItem value="fade" className={cn(isGlass && managementStyles.gallerySelectItem)}>Fade</SelectItem>
                  <SelectItem value="slide" className={cn(isGlass && managementStyles.gallerySelectItem)}>Slide</SelectItem>
                  <SelectItem value="none" className={cn(isGlass && managementStyles.gallerySelectItem)}>None</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="ss-caption" className="text-sm">Show guest name / caption</Label>
            <Switch disabled={readOnly} id="ss-caption" checked={value.show_caption} onCheckedChange={(v) => set('show_caption', v)} className={cn(isGlass && managementStyles.galleryViewToggle)} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="ss-loop" className="text-sm">Loop continuously</Label>
            <Switch disabled={readOnly} id="ss-loop" checked={value.loop} onCheckedChange={(v) => set('loop', v)} className={cn(isGlass && managementStyles.galleryViewToggle)} />
          </div>
        </div>
      </div>

      {!automaticInclusion && <div
        className={SETTINGS_ROW_GRID_CLASS}
        data-slideshow-secondary-grid
      >
        <div className={cn('rounded-xl border border-border p-4 space-y-3', isGlass && managementStyles.galleryViewInsetPanel)} data-slideshow-workspace-card="albums">
          <p className={cn('text-sm font-semibold text-[#1D1D1F] mb-6', isGlass && managementStyles.eventBrandingBorder)}>Albums</p>
          {automaticInclusion ? <p className="text-sm">All albums are included automatically.</p> : <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={readOnly}
              aria-pressed={value.albums.length === 0}
              onClick={() => set('albums', [])}
              className={cn(
                `h-9 px-3 rounded-full text-sm border transition-colors ${value.albums.length === 0 ? 'bg-[#967A59] text-white border-[#967A59]' : 'bg-background text-[#1D1D1F] border-border hover:bg-muted'}`,
                isGlass && managementStyles.galleryControl,
                isGlass && value.albums.length === 0 && managementStyles.galleryControlActive,
              )}
            >
              {value.albums.length === 0 && <Check className="h-3.5 w-3.5 mr-1 inline" />}All Albums
            </button>
            {MANAGEABLE_GALLERY_ALBUMS.map(a => {
              const active = value.albums.some(selected => normaliseGalleryAlbum(selected) === a);
              return (
                <button
                  key={a}
                  type="button"
                  disabled={readOnly}
                  aria-pressed={active}
                  onClick={() => toggleAlbum(a)}
                  className={cn(
                    `h-9 px-3 rounded-full text-sm border transition-colors ${active ? 'bg-[#967A59] text-white border-[#967A59]' : 'bg-background text-[#1D1D1F] border-border hover:bg-muted'}`,
                    isGlass && managementStyles.galleryControl,
                    isGlass && active && managementStyles.galleryControlActive,
                  )}
                >
                  {active && <Check className="h-3.5 w-3.5 mr-1 inline" />}{a}
                </button>
              );
            })}
          </div>}
          {!automaticInclusion && <p className="text-xs text-muted-foreground">No albums selected means every album is shown.</p>}
        </div>

        <div className={cn('rounded-xl border border-border p-4 space-y-4', isGlass && managementStyles.galleryViewInsetPanel)} data-slideshow-workspace-card="media-types">
          <p className={cn('text-sm font-semibold text-[#1D1D1F] mb-6', isGlass && managementStyles.eventBrandingBorder)}>Media types</p>
          {automaticInclusion ? <p className="text-sm">Photos, videos, booth captures and guestbook messages are included automatically.</p> : <>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="ss-photos" className="text-sm">Include Photos</Label>
            <Switch disabled={readOnly} id="ss-photos" checked={value.include_photos} onCheckedChange={(v) => toggleKind('include_photos', v)} className={cn(isGlass && managementStyles.galleryViewToggle)} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="ss-videos" className="text-sm">Include Videos</Label>
            <Switch disabled={readOnly} id="ss-videos" checked={value.include_videos} onCheckedChange={(v) => toggleKind('include_videos', v)} className={cn(isGlass && managementStyles.galleryViewToggle)} />
          </div>
          <p className="text-xs text-muted-foreground">At least one media type must always remain enabled.</p>
          </>}
        </div>

        <div className={cn('rounded-xl border border-border p-4 space-y-3', isGlass && managementStyles.galleryViewInsetPanel)} data-slideshow-workspace-card="save-settings">
          <p className={cn('text-sm font-semibold text-[#1D1D1F] mb-6', isGlass && managementStyles.eventBrandingBorder)}>Save settings</p>
          <p className="text-xs text-muted-foreground">{automaticInclusion ? "New uploads appear automatically. Previously hidden content stays hidden." : "Only approved, visible media ever appears in the Live Slideshow."}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button className={cn('lv-premium-shade h-11', isGlass && [managementStyles.gallerySaveAction, managementStyles.saveBrandingContentShadow, managementStyles.slideshowSaveAction])} onClick={save} disabled={readOnly || saving || !dirty}>
              {saving ? <LoaderCircle size={16} strokeWidth={1.8} className="mr-1.5 animate-spin" /> : <Save size={16} strokeWidth={1.8} className="mr-1.5" />} Save Settings
            </Button>
            {!readOnly && dirty && (
              <Button variant="outline" className={cn('lv-premium-shade h-11', isGlass && managementStyles.galleryControl)} onClick={() => onChange(saved)} disabled={saving}>
                Discard changes
              </Button>
            )}
          </div>
        </div>
      </div>}
    </Card>
  );
};

export default GallerySlideshowSettingsCard;
