import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/enhanced-button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, Trash2, Camera, TriangleAlert, ExternalLink, EyeOff, Check, CircleCheck, Circle, X, Search, FolderOpen, Images } from 'lucide-react';
import { categoryOf, publicGalleryItems } from '@/lib/mediaPrivacy';
import { orderPhotoBoothItems } from '@/lib/photoBoothSessions';
import type { GalleryItem, GalleryAlbum } from '@/hooks/useEventMediaGallery';
import { GALLERY_ALBUMS } from '@/hooks/useEventMediaGallery';
import {
  MANAGEABLE_GALLERY_ALBUMS,
  normaliseGalleryAlbum,
  type ManageableGalleryAlbum,
} from '@/lib/galleryAlbumOptions';
import { useToast } from '@/hooks/use-toast';
import { MediaThumb } from './MediaThumb';
import {GuestbookMessageCardPreview} from './GuestbookMessageCardPreview';
import { GalleryLightbox } from './GalleryLightbox';
import { downloadSignedUrl, filenameFor } from './galleryFile';
import managementStyles from './photoVideoSharingManagement.module.css';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const uploadDateFormat = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
const uploadTimeFormat = new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true });

type Filter = 'all' | 'approved' | 'hidden';
type MediaTypeFilter = 'all' | 'photos' | 'videos' | 'photo-booth';
type SortMode = 'newest' | 'oldest';
type AlbumFilter = 'all' | GalleryAlbum;

const ALBUM_FILTERS: { value: AlbumFilter; label: string }[] = [
  { value: 'all', label: 'All Albums' },
  ...GALLERY_ALBUMS.map(a => ({ value: a as AlbumFilter, label: a })),
];


export const GalleryGrid: React.FC<{
  items: GalleryItem[];
  onDelete: (id: string) => void | Promise<void>;
  /** Preferred bulk-safe delete: resolves with exactly which IDs the backend removed. */
  onDeleteMany?: (ids: string[]) => Promise<{ deletedIds: string[]; failedIds: string[]; storageFailedPaths: string[] }>;
  onSetModeration: (id: string, status: 'approved' | 'hidden') => Promise<void>;
  onSetAlbum: (id: string, album: GalleryAlbum | null) => Promise<void>;
  onBulkSetAlbum: (ids: string[], album: GalleryAlbum | null) => Promise<number>;
  /** Optional heading overrides (used by feature workspaces such as Photo Booth). */
  title?: string;
  description?: string;
  emptyText?: string;
  /** Black gallery surface (Photo & Video Sharing workspace). */
  dark?: boolean;
  /** Route-scoped smoked-glass treatment for the Photo & Video Sharing workspace. */
  appearance?: 'default' | 'espresso-glass';
  /** Event name used for customer-friendly shared-photo download filenames. */
  eventName?: string | null;
  /**
   * Scoped opt-out: removes the per-card hover action overlay entirely
   * (Photo & Video Sharing workspace). Actions move to selection mode only.
   */
  hideCardActions?: boolean;
  /** Owner sharing manager: clean uploader-only photo cards. */
  streamlinedCards?: boolean;
  eventDate?: string | null;
  /** Sharing manager: omit redundant status shortcuts while always showing all statuses. */
  hideStatusShortcuts?: boolean;
  /** Sharing manager: omit repeated approved overlays; meaningful hidden badges remain. */
  hideApprovedBadges?: boolean;
  /** Digital Photo Booth: order each capture set strip-first. */
  boothSetOrder?: boolean;
  /** Optional controls rendered at the far right of the header row. */
  headerRight?: React.ReactNode;
  toolbarRight?: React.ReactNode;
  /** Hide album filtering and per-item album actions (Photo Booth workspace). */
  hideAlbumFeature?: boolean;
  /** Granted only after authoritative event ownership/admin verification. */
  canDelete?: boolean;
  /** Owner-support mode: local browsing only; no moderation, sharing or deletion. */
  readOnly?: boolean;
  readOnlyMediaRenderer?: (item: GalleryItem, photoFit: 'cover' | 'contain') => React.ReactNode;
}> = ({ items: itemsProp, onDelete, onDeleteMany, onSetModeration, onSetAlbum, onBulkSetAlbum, title, description, emptyText, dark, appearance = 'default', eventName, eventDate, hideCardActions, streamlinedCards = false, hideStatusShortcuts = false, hideApprovedBadges = false, boothSetOrder, headerRight, toolbarRight, hideAlbumFeature, readOnly = false, canDelete = false, readOnlyMediaRenderer }) => {
  // Defence in depth: private Guestbook content is never rendered in a gallery grid.
  const items = React.useMemo(() => publicGalleryItems(itemsProp), [itemsProp]);
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [selectedFilter, setFilter] = useState<Filter>('all');
  const filter: Filter = hideStatusShortcuts ? 'all' : selectedFilter;
  const [albumFilter, setAlbumFilter] = useState<AlbumFilter>('all');
  const [mediaType, setMediaType] = useState<MediaTypeFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [search, setSearch] = useState('');
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => { if (!canDelete) setConfirmDelete(false); }, [canDelete]);
  const { toast } = useToast();
  const showAlbumControls = !hideAlbumFeature;
  const isEspressoGallery = appearance === 'espresso-glass';

  // Apply search + media type + album first; moderation counts reflect this subset.
  const searchedTyped = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(i => {
      if (mediaType === 'photos' && i.kind !== 'photo') return false;
      if (mediaType === 'videos' && i.kind !== 'video') return false;
      if (mediaType === 'photo-booth' && categoryOf(i) !== 'photo_booth') return false;
      if (showAlbumControls && albumFilter !== 'all') {
        if (isEspressoGallery) {
          if (normaliseGalleryAlbum(i.album) !== albumFilter) return false;
        } else if (albumFilter === 'Other') {
          if (i.album !== null && i.album !== 'Other') return false;
        } else if (i.album !== albumFilter) {
          return false;
        }
      }
      if (q) {
        const hay = `${i.uploader_name || ''} ${i.caption || ''} ${i.guestbook_message || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, mediaType, search, albumFilter, isEspressoGallery, showAlbumControls]);

  const counts = useMemo(() => {
    const approved = searchedTyped.filter(i => i.moderation_status === 'approved').length;
    const hidden = searchedTyped.filter(i => i.moderation_status === 'hidden').length;
    return { all: searchedTyped.length, approved, hidden };
  }, [searchedTyped]);

  const filtered = useMemo(() => {
    const base = filter === 'all' ? searchedTyped : searchedTyped.filter(i => i.moderation_status === filter);
    if (boothSetOrder) {
      return orderPhotoBoothItems(base, sortMode);
    }
    const sorted = [...base].sort((a, b) => {
      const ta = a.uploaded_at ? Date.parse(a.uploaded_at) : 0;
      const tb = b.uploaded_at ? Date.parse(b.uploaded_at) : 0;
      return sortMode === 'newest' ? tb - ta : ta - tb;
    });
    return sorted;
  }, [searchedTyped, filter, sortMode, boothSetOrder]);

  // Lightbox navigates approved items only (never hidden/unapproved).
  const lightboxItems = useMemo(
    () => filtered.filter(i => i.moderation_status === 'approved' && !!i.signed_url),
    [filtered, streamlinedCards]
  );
  const lightboxIndex = useMemo(
    () => (lightboxId ? lightboxItems.findIndex(i => i.id === lightboxId) : -1),
    [lightboxId, lightboxItems]
  );
  // Close if the open item is no longer navigable (hidden, deleted or filtered out).
  useEffect(() => {
    if (lightboxId && lightboxIndex === -1) setLightboxId(null);
  }, [lightboxId, lightboxIndex]);


  // Clean up selection when items change (deleted items)
  useEffect(() => {
    setSelected(prev => {
      const valid = new Set(items.map(i => i.id));
      const next = new Set<string>();
      prev.forEach(id => { if (valid.has(id)) next.add(id); });
      return next.size === prev.size ? prev : next;
    });
  }, [items]);

  const exitSelectMode = () => { setSelectMode(false); setSelected(new Set()); };

  const toggleOne = (id: string) => {
    if (streamlinedCards && items.some(item => item.id === id && categoryOf(item) === 'guestbook_text')) return;
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const visibleIds = useMemo(() => filtered.filter(i => !(streamlinedCards && categoryOf(i) === 'guestbook_text')).map(i => i.id), [filtered, streamlinedCards]);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selected.has(id));

  const selectAllVisible = () => {
    setSelected(prev => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visibleIds.forEach(id => next.delete(id));
      } else {
        visibleIds.forEach(id => next.add(id));
      }
      return next;
    });
  };

  const toggleModeration = async (it: GalleryItem) => {
    if (readOnly) return;
    const next = it.moderation_status === 'approved' ? 'hidden' : 'approved';
    try {
      await onSetModeration(it.id, next);
      toast({ title: next === 'hidden' ? 'Item hidden' : 'Item approved' });
    } catch (e: any) {
      toast({ title: 'Could not update', description: e?.message, variant: 'destructive' });
    }
  };

  // Bulk actions only act on items that are BOTH selected AND currently visible.
  const selectedItems = useMemo(
    () => filtered.filter(i => selected.has(i.id)),
    [filtered, selected]
  );
  const visibleSelectedCount = selectedItems.length;

  const bulkSetModeration = async (status: 'approved' | 'hidden') => {
    if (selectedItems.length === 0) return;
    setBulkBusy(true);
    let ok = 0, fail = 0;
    for (const it of selectedItems) {
      if (it.moderation_status === status) { ok++; continue; }
      try { await onSetModeration(it.id, status); ok++; } catch { fail++; }
    }
    setBulkBusy(false);
    toast({
      title: status === 'approved' ? `Approved ${ok} item${ok === 1 ? '' : 's'}` : `Hid ${ok} item${ok === 1 ? '' : 's'}`,
      description: fail > 0 ? `${fail} failed` : undefined,
      variant: fail > 0 ? 'destructive' : undefined,
    });
  };

  /**
   * The single authoritative delete path for this section — used by the hover
   * rubbish-bin button, "Delete Selected" and the bulk toolbar Delete button.
   * Cards stay visible until the backend confirms deletion.
   */
  const runDelete = async (ids: string[]) => {
    if (readOnly || !canDelete) return;
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      const res = onDeleteMany
        ? await onDeleteMany(ids)
        : await (async () => {
            const deletedIds: string[] = [];
            const failedIds: string[] = [];
            for (const id of ids) {
              try { await onDelete(id); deletedIds.push(id); } catch { failedIds.push(id); }
            }
            return { deletedIds, failedIds, storageFailedPaths: [] };
          })();

      // Clear ONLY successfully deleted items from the selection.
      if (res.deletedIds.length > 0) {
        setSelected(prev => {
          const next = new Set(prev);
          res.deletedIds.forEach(id => next.delete(id));
          return next;
        });
      }

      if (res.failedIds.length > 0) {
        toast({
          title: res.deletedIds.length > 0
            ? `Deleted ${res.deletedIds.length} of ${ids.length}`
            : 'Nothing was deleted',
          description: `${res.failedIds.length} item${res.failedIds.length === 1 ? '' : 's'} could not be deleted. Please refresh and try again.`,
          variant: 'destructive',
        });
      } else {
        toast({ title: `Deleted ${res.deletedIds.length} item${res.deletedIds.length === 1 ? '' : 's'}` });
      }
    } catch (e: any) {
      toast({
        title: 'Delete failed',
        description: e?.message || 'The media could not be deleted. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const bulkDelete = async () => {
    setConfirmDelete(false);
    const ids = selectedItems.map(i => i.id);
    if (ids.length === 0) return;
    await runDelete(ids);
    setSelected(prev => {
      // Leave select mode only when nothing is left selected.
      if (prev.size === 0) setSelectMode(false);
      return prev;
    });
  };

  const bulkDownload = async () => {
    const withUrl = selectedItems.filter(i => i.signed_url);
    if (withUrl.length === 0) {
      toast({ title: 'Nothing to download', description: 'Selected items have no preview URLs yet.', variant: 'destructive' });
      return;
    }
    setBulkBusy(true);
    toast({ title: `Downloading ${withUrl.length} file${withUrl.length === 1 ? '' : 's'}…` });
    for (let i = 0; i < withUrl.length; i++) {
      const it = withUrl[i];
      // sequential, one-by-one, small gap so browser doesn't drop downloads
      // eslint-disable-next-line no-await-in-loop
      await downloadSignedUrl(it.signed_url!, filenameFor(it, eventName));
      // eslint-disable-next-line no-await-in-loop
      await new Promise(r => setTimeout(r, 350));
    }
    setBulkBusy(false);
  };

  const bulkMoveToAlbum = async (album: GalleryAlbum | null) => {
    if (selectedItems.length === 0) return;
    setBulkBusy(true);
    try {
      const n = await onBulkSetAlbum(selectedItems.map(i => i.id), album);
      toast({ title: album ? `Moved ${n} to ${album}` : `Removed album from ${n} item${n === 1 ? '' : 's'}` });
    } catch (e: any) {
      toast({ title: 'Could not move items', description: e?.message, variant: 'destructive' });
    } finally {
      setBulkBusy(false);
    }
  };

  const moveSingleToAlbum = async (id: string, album: GalleryAlbum | null) => {
    if (readOnly) return;
    try {
      await onSetAlbum(id, album);
      toast({ title: album ? `Moved to ${album}` : 'Removed from album' });
    } catch (e: any) {
      toast({ title: 'Could not move item', description: e?.message, variant: 'destructive' });
    }
  };

  if (items.length === 0) {
    return (
      <div
        data-appearance={isEspressoGallery ? 'espresso-glass' : undefined}
        className={`p-12 text-center rounded-2xl border ${isEspressoGallery ? managementStyles.galleryPanel : dark ? 'bg-black border-white/15' : 'bg-white border-border'}`}
      >
        <Camera className={`h-12 w-12 mx-auto mb-3 ${isEspressoGallery ? managementStyles.galleryWarmIcon : dark ? 'text-white/80' : 'text-muted-foreground'}`} />
        <p className={dark ? 'text-white/80' : 'text-muted-foreground'}>{emptyText || 'No uploads yet — share the QR code with your guests.'}</p>
      </div>
    );
  }

  const FilterBtn = ({ value, label, count }: { value: Filter; label: string; count: number }) => (
    <button
      onClick={() => setFilter(value)}
      className={`lv-premium-shade px-3 h-9 rounded-md text-sm border transition-colors ${
        isEspressoGallery
          ? `bg-transparent ${managementStyles.galleryControl} ${filter === value ? managementStyles.galleryControlActive : ''}`
          : filter === value
            ? 'bg-[#967A59] text-white border-[#967A59]'
            : 'bg-white text-[#1D1D1F] border-border hover:bg-muted'
      }`}
      type="button"
    >
      {label} <span className="opacity-75">({count})</span>
    </button>
  );

  const selectControls = (
    <div className="flex gap-2 flex-wrap items-center">
      {!selectMode ? (
        <Button
          className={`lv-premium-shade ${isEspressoGallery ? `bg-transparent ${managementStyles.galleryControl}` : ''}`}
          variant="outline"
          size="sm"
          onClick={() => setSelectMode(true)}
        >
          <CircleCheck className="h-4 w-4 mr-1" /> Select
        </Button>
      ) : (
        <>
          <Button
            className={`lv-premium-shade ${isEspressoGallery ? managementStyles.galleryControl : ''}`}
            variant="outline"
            size="sm"
            onClick={selectAllVisible}
          >
            <CircleCheck className="h-4 w-4 mr-1" />
            {allVisibleSelected ? 'Deselect All' : 'Select All'}
          </Button>
          {canDelete && visibleSelectedCount > 0 && (
            <Button
              className="lv-premium-shade"
              variant="destructive"
              size="sm"
              disabled={bulkBusy}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4 mr-1" /> Delete Selected ({visibleSelectedCount})
            </Button>
          )}
          <Button
            className={`lv-premium-shade ${isEspressoGallery ? managementStyles.galleryControl : ''}`}
            variant="outline"
            size="sm"
            onClick={exitSelectMode}
          >
            <X className="h-4 w-4 mr-1" /> Cancel
          </Button>
        </>
      )}
    </div>
  );

  return (
    <div
      data-streamlined-gallery={streamlinedCards || undefined}
      data-appearance={isEspressoGallery ? 'espresso-glass' : undefined}
      className={`p-4 sm:p-5 overflow-hidden rounded-2xl border ${isEspressoGallery ? managementStyles.galleryPanel : dark ? 'bg-black border-white/15' : 'bg-white border-border'}`}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
        <div className="min-w-0">
          <h2 className={`text-xl font-bold flex items-center gap-2 ${isEspressoGallery ? managementStyles.galleryViewHeading : ''}`} style={isEspressoGallery ? undefined : { color: dark ? '#FFFFFF' : '#000000' }}><Images className={`h-5 w-5 text-[#967A59] shrink-0 ${isEspressoGallery ? managementStyles.galleryWarmIcon : ''}`} /> {title || 'Guest Uploads'} ({items.length}{streamlinedCards ? ' - uploads' : ''})</h2>
          <p className={`text-sm mt-1 break-words ${isEspressoGallery ? managementStyles.gallerySecondaryText : ''}`} style={{ color: dark ? 'rgba(255,255,255,0.85)' : '#1a1a1a' }}>{description || 'Review, organise, approve, hide and download guest photos, videos and messages.'}</p>
        </div>
        {headerRight && (
          <div className="w-full lg:w-auto lg:ml-auto shrink-0">{headerRight}</div>
        )}
      </div>


      {/* Search + status + type + sort + select */}
      <div data-testid="gallery-toolbar" className="flex flex-wrap items-center gap-2 mb-3">
        <div data-gallery-search className="relative flex-1 min-w-[15rem] max-w-[38rem]">
          <Search className={`h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none ${isEspressoGallery ? managementStyles.galleryWarmIcon : ''}`} />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label="Search uploader, caption or message"
            placeholder="Search uploader, caption or message…"
            className={`h-9 pl-9 bg-white text-[#1D1D1F] ${isEspressoGallery ? managementStyles.galleryControl : ''}`}
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch('')}
              className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground ${isEspressoGallery ? `bg-transparent border-transparent ${managementStyles.galleryClearControl}` : ''}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {!streamlinedCards && <FilterBtn value="all" label="All Statuses" count={counts.all} />}
        {!hideStatusShortcuts && <FilterBtn value="approved" label="Approved" count={counts.approved} />}
        {!hideStatusShortcuts && <FilterBtn value="hidden" label="Hidden" count={counts.hidden} />}
        <Select value={mediaType} onValueChange={(v) => setMediaType(v as MediaTypeFilter)}>
          <SelectTrigger aria-label="Filter by media type" className={`h-9 w-full sm:w-[140px] shrink-0 bg-white text-[#1D1D1F] ${isEspressoGallery ? `bg-transparent ${managementStyles.galleryControl}` : ''}`}><SelectValue /></SelectTrigger>
          <SelectContent className={isEspressoGallery ? managementStyles.gallerySelectContent : undefined}>
            <SelectItem className={isEspressoGallery ? managementStyles.gallerySelectItem : undefined} value="all">{isEspressoGallery ? 'All Media' : 'All media'}</SelectItem>
            <SelectItem className={isEspressoGallery ? managementStyles.gallerySelectItem : undefined} value="photos">Photos</SelectItem>
            <SelectItem className={isEspressoGallery ? managementStyles.gallerySelectItem : undefined} value="videos">Videos</SelectItem>
            {isEspressoGallery && (
              <SelectItem className={managementStyles.gallerySelectItem} value="photo-booth">Photo Booth</SelectItem>
            )}
          </SelectContent>
        </Select>
        {showAlbumControls && isEspressoGallery && (
          <Select value={albumFilter} onValueChange={(v) => setAlbumFilter(v as AlbumFilter)}>
            <SelectTrigger
              aria-label="Filter by album"
              className={`h-9 w-full sm:w-[140px] shrink-0 bg-transparent ${managementStyles.galleryControl}`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className={managementStyles.gallerySelectContent}>
              <SelectItem className={managementStyles.gallerySelectItem} value="all">All Albums</SelectItem>
              {MANAGEABLE_GALLERY_ALBUMS.map(album => (
                <SelectItem className={managementStyles.gallerySelectItem} key={album} value={album}>{album}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select value={sortMode} onValueChange={(v) => setSortMode(v as SortMode)}>
          <SelectTrigger aria-label="Sort media" className={`h-9 w-full sm:w-[150px] shrink-0 bg-white text-[#1D1D1F] ${isEspressoGallery ? `bg-transparent ${managementStyles.galleryControl}` : ''}`}><SelectValue /></SelectTrigger>
          <SelectContent className={isEspressoGallery ? managementStyles.gallerySelectContent : undefined}>
            <SelectItem className={isEspressoGallery ? managementStyles.gallerySelectItem : undefined} value="newest">Newest first</SelectItem>
            <SelectItem className={isEspressoGallery ? managementStyles.gallerySelectItem : undefined} value="oldest">Oldest first</SelectItem>
          </SelectContent>
        </Select>
        {!readOnly && <div className="shrink-0">{selectControls}</div>}
        {toolbarRight && <div className="shrink-0 w-full sm:w-auto">{toolbarRight}</div>}
      </div>

      {showAlbumControls && !isEspressoGallery && (
        <div className="flex gap-2 flex-wrap mb-5 items-center">
          <FolderOpen className={`h-4 w-4 ${dark ? 'text-white' : 'text-[#6E6E73]'} ${isEspressoGallery ? managementStyles.galleryWarmIcon : ''}`} />
          <span className={`text-xs mr-1 ${dark ? 'text-white' : 'text-[#6E6E73]'} ${isEspressoGallery ? managementStyles.gallerySecondaryText : ''}`}>Album:</span>
          {ALBUM_FILTERS.map(a => {
            const active = albumFilter === a.value;
            return (
              <button
                key={a.value}
                type="button"
                onClick={() => setAlbumFilter(a.value)}
                className={`lv-premium-shade px-3 h-8 rounded-md text-xs border transition-colors ${
                  isEspressoGallery
                    ? `bg-transparent ${managementStyles.galleryControl} ${active ? managementStyles.galleryControlActive : ''}`
                    : active ? 'bg-[#967A59] text-white border-[#967A59]' : 'bg-white text-[#1D1D1F] border-border hover:bg-muted'
                }`}
              >
                {a.label}
              </button>
            );
          })}
          <div className={`w-px h-5 mx-1 ${dark ? 'bg-white/30' : 'bg-border'} ${isEspressoGallery ? managementStyles.galleryDivider : ''}`} />
        </div>
      )}





      {!readOnly && selectMode && (
        <div className={`flex items-center justify-between gap-3 flex-wrap mb-4 p-3 rounded-md border border-border bg-muted/40 ${isEspressoGallery ? managementStyles.galleryViewInsetPanel : ''}`}>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={selectAllVisible}
              className={`gallery-select-visible lv-premium-shade px-3 h-9 rounded-md text-sm border bg-white text-[#1D1D1F] border-border hover:bg-muted ${isEspressoGallery ? managementStyles.galleryControl : ''}`}
            >
              {allVisibleSelected ? 'Clear visible' : `Select all visible (${visibleIds.length})`}
            </button>
            <span className={`text-sm text-muted-foreground ${isEspressoGallery ? managementStyles.gallerySecondaryText : ''}`}>
              {visibleSelectedCount} selected{selected.size > visibleSelectedCount ? ` (${selected.size - visibleSelectedCount} hidden by filters)` : ''}
            </span>
          </div>
          <div className="flex gap-2 flex-wrap">
            {!streamlinedCards && <>
            <Button
              className={`lv-premium-shade ${isEspressoGallery ? managementStyles.galleryControl : ''}`}
              variant="outline"
              size="sm"
              disabled={bulkBusy || visibleSelectedCount === 0}
              onClick={() => bulkSetModeration('approved')}
            >
              <Check className="h-4 w-4 mr-1 text-green-600" /> Approve
            </Button>
            <Button
              className={`lv-premium-shade ${isEspressoGallery ? managementStyles.galleryControl : ''}`}
              variant="outline"
              size="sm"
              disabled={bulkBusy || visibleSelectedCount === 0}
              onClick={() => bulkSetModeration('hidden')}
            >
              <EyeOff className="h-4 w-4 mr-1 text-amber-600" /> Hide
            </Button>
            </>}
            {showAlbumControls && (
              <Select
                disabled={bulkBusy || visibleSelectedCount === 0}
                value=""
                onValueChange={(v) => bulkMoveToAlbum(
                  isEspressoGallery
                    ? (v as ManageableGalleryAlbum)
                    : v === '__none__' ? null : (v as GalleryAlbum),
                )}
              >
                <SelectTrigger className={`lv-premium-shade h-9 w-full sm:w-[170px] bg-white ${isEspressoGallery ? `bg-transparent ${managementStyles.galleryControl}` : ''}`}>
                  <span className="flex items-center text-sm min-w-0">
                    <FolderOpen className="h-4 w-4 mr-1 text-[#967A59] shrink-0" /> <span className="truncate">Move to album…</span>
                  </span>
                </SelectTrigger>

                <SelectContent className={isEspressoGallery ? managementStyles.gallerySelectContent : undefined}>
                  {(isEspressoGallery ? MANAGEABLE_GALLERY_ALBUMS : GALLERY_ALBUMS).map(a => (
                    <SelectItem className={isEspressoGallery ? managementStyles.gallerySelectItem : undefined} key={a} value={a}>{a}</SelectItem>
                  ))}
                  {!isEspressoGallery && <SelectItem value="__none__">No album</SelectItem>}
                </SelectContent>
              </Select>
            )}

            <Button
              className={`lv-premium-shade ${isEspressoGallery ? managementStyles.galleryControl : ''}`}
              variant="outline"
              size="sm"
              disabled={bulkBusy || visibleSelectedCount === 0}
              onClick={bulkDownload}
            >
              <Download className="h-4 w-4 mr-1" /> Download
            </Button>
            {canDelete && (<Button
              className="lv-premium-shade"
              variant="destructive"
              size="sm"
              disabled={bulkBusy || visibleSelectedCount === 0}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4 mr-1" /> Delete
            </Button>)}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <p className={`text-sm py-8 text-center ${isEspressoGallery ? managementStyles.gallerySecondaryText : dark ? 'text-white/70' : 'text-muted-foreground'}`}>No items in this view.</p>
      ) : (
        <div
          className={
            boothSetOrder
              // Booth captures: same card width as the standard grid, but doubled
              // horizontal gaps and centred rows (max 5 cards per row on desktop).
              ? 'flex flex-wrap justify-center gap-x-4 sm:gap-x-5 gap-y-2.5'
              : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-2.5'
          }
        >
          {filtered.map(it => {
            const isWrittenMemory = streamlinedCards && categoryOf(it) === 'guestbook_text';
            const isHidden = it.moderation_status === 'hidden';
            const isSelected = selected.has(it.id);
            const isCompletedPhotoBoothStrip = Boolean(boothSetOrder && it.kind === 'photo' && it.is_photo_booth_strip);
            const uploaderLabel = it.uploader_name || 'Anonymous guest';
            const uploadedDate = it.uploaded_at ? new Date(it.uploaded_at) : null;
            const uploadStamp = uploadedDate && !Number.isNaN(uploadedDate.getTime()) ? {
              date: uploadDateFormat.format(uploadedDate).replaceAll('/', '-'),
              time: uploadTimeFormat.format(uploadedDate).replace(':', '.').replace(/\s/g, '').toLowerCase(),
            } : null;
            const footerMessages = Array.from(new Set(
              [it.caption, it.guestbook_message]
                .filter((message): message is string => typeof message === 'string' && message.trim().length > 0)
                .map(message => message.trim()),
            ));
            return (
              <div
                key={it.id}
                style={streamlinedCards ? { contentVisibility: 'auto', containIntrinsicSize: 'auto 300px' } : undefined}
                data-photo-booth-capture={boothSetOrder ? (isCompletedPhotoBoothStrip ? 'strip' : 'individual') : undefined}
                className={`relative group overflow-hidden bg-white flex flex-col ${isEspressoGallery ? managementStyles.galleryMediaTile : ''} ${
                  boothSetOrder
                    ? `border border-[#472c1d] w-[calc((100%-0.5rem)/2)] sm:w-[calc((100%-1.25rem)/3)] md:w-[calc((100%-1.875rem)/4)] lg:w-[calc((100%-2.5rem)/5)] xl:w-[calc((100%-3.125rem)/6)] ${managementStyles.boothCaptureTile}`
                    : 'border border-black'
                } ${
                  isSelected ? 'ring-2 ring-[#967A59]' : ''
                } ${isHidden ? 'opacity-60' : ''}`}
              >
                {/* Photo Booth cards retain their original overall height while
                    transferring space from the compact footer to this preview. */}
                <div className={`relative w-full overflow-hidden ${boothSetOrder ? managementStyles.boothCapturePreview : 'aspect-square'}`}>
                  {readOnly && readOnlyMediaRenderer ? readOnlyMediaRenderer(it,isCompletedPhotoBoothStrip ? 'contain' : 'cover') : <MediaThumb
                    item={it}
                    previewContent={isWrittenMemory ? <GuestbookMessageCardPreview message={{name:it.uploader_name,message:it.guestbook_message || it.caption || '',at:it.uploaded_at}} event={{name:eventName,date:eventDate}} firstPageOnly className="absolute inset-0 bg-[#faf7f0]" imageClassName="absolute inset-0 w-full h-full object-contain" /> : undefined}
                    photoFit={isCompletedPhotoBoothStrip ? 'contain' : 'cover'}
                    appearance={isEspressoGallery ? 'espresso-glass' : 'default'}
                    onOpen={() => {
                      if (selectMode && !isWrittenMemory) { toggleOne(it.id); return; }
                      if (it.signed_url) setLightboxId(it.id);
                    }}
                  />}

                  {selectMode && !isWrittenMemory && (
                    <button
                      data-gallery-selection-overlay
                      type="button"
                      onClick={(e) => { e.stopPropagation(); toggleOne(it.id); }}
                      className="absolute inset-0 z-20 flex items-start justify-start p-1.5 bg-black/0 hover:bg-black/10 transition-colors"
                      aria-label={isSelected ? 'Deselect' : 'Select'}
                    >
                      <span className={`rounded-full p-0.5 ${isSelected ? 'bg-[#967A59] text-white' : 'bg-white/90 text-[#1D1D1F]'}`}>
                        {isSelected ? <CircleCheck className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                      </span>
                    </button>
                  )}

                  {/* Approved overlays are optional; hidden status remains meaningful. */}
                  {(isHidden || !hideApprovedBadges) && <div className="absolute top-1 left-1 z-10 flex flex-col items-start gap-1 pointer-events-none">
                    <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded uppercase tracking-wide ${isHidden ? 'bg-black/70 text-white' : 'bg-green-600/85 text-white'}`}>{isHidden ? 'Hidden' : 'Approved'}</span>
                  </div>}

                  {!readOnly && !selectMode && !hideCardActions && (
                    <div data-gallery-media-actions className="absolute top-1 right-1 grid grid-cols-2 sm:flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity z-10">
                      {it.signed_url && (
                        <button
                          onClick={() => window.open(it.signed_url!, '_blank', 'noopener,noreferrer')}
                          className="bg-white/90 rounded-md p-1 hover:bg-white min-h-11 min-w-11 sm:min-h-0 sm:min-w-0"
                          title="Open in new tab"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {it.signed_url && (
                        <button
                          onClick={() => downloadSignedUrl(it.signed_url!, filenameFor(it, eventName))}
                          className="bg-white/90 rounded-md p-1 hover:bg-white min-h-11 min-w-11 sm:min-h-0 sm:min-w-0"
                          title="Download"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => toggleModeration(it)}
                        className="bg-white/90 rounded-md p-1 hover:bg-white min-h-11 min-w-11 sm:min-h-0 sm:min-w-0"
                        title={isHidden ? 'Approve / show again' : 'Hide from guests'}
                      >
                        {isHidden ? <Check className="h-3.5 w-3.5 text-green-600" /> : <EyeOff className="h-3.5 w-3.5 text-amber-600" />}
                      </button>
                      {canDelete && (<button
                        onClick={() => { if (confirm('Delete this upload? This also removes the file from storage.')) runDelete([it.id]); }}
                        className="bg-white/90 rounded-md p-1 hover:bg-white min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>)}
                    </div>
                  )}

                  {/* Guest reactions (read-only for host) */}
                  {!isEspressoGallery && (it.like_count ?? 0) > 0 && (
                    <div className="absolute bottom-1 left-1 z-10 pointer-events-none flex items-center gap-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      <span aria-hidden>❤️</span>
                      <span>{it.like_count}</span>
                    </div>
                  )}
                </div>


                {/* Meta strip */}
                {isEspressoGallery ? (
                  <div className={`${managementStyles.galleryMediaFooter} ${boothSetOrder ? managementStyles.boothCaptureFooter : ''}`}>
                    <div className={managementStyles.galleryMediaFooterRow}>
                      <div className={managementStyles.galleryMediaFooterName} title={uploaderLabel}>
                        {uploaderLabel}
                      </div>
                      {streamlinedCards && uploadStamp && <time data-gallery-upload-timestamp dateTime={it.uploaded_at!}>
                        <span>{uploadStamp.date}</span>
                        <span>{uploadStamp.time}</span>
                      </time>}
                      {!streamlinedCards && <span
                        className={managementStyles.galleryGuestHearts}
                        aria-label={`${it.like_count ?? 0} guest likes`}
                        title="Guest likes"
                      >
                        <span aria-hidden="true">❤️</span>
                        <span>{it.like_count ?? 0}</span>
                      </span>}
                      {showAlbumControls && (
                        <Select
                          disabled={readOnly}
                          value={normaliseGalleryAlbum(it.album)}
                          onValueChange={(value) => moveSingleToAlbum(it.id, value as ManageableGalleryAlbum)}
                        >
                          <SelectTrigger
                            aria-label={`Change album for ${uploaderLabel}`}
                            className={`h-7 w-[5rem] shrink-0 bg-transparent px-1 text-[10px] ${managementStyles.galleryControl} ${managementStyles.galleryFooterSelect}`}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className={managementStyles.gallerySelectContent}>
                            {MANAGEABLE_GALLERY_ALBUMS.map(album => (
                              <SelectItem className={managementStyles.gallerySelectItem} key={album} value={album}>{album}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                    {!streamlinedCards && !boothSetOrder && footerMessages.map(message => (
                      <div className={managementStyles.galleryMediaFooterMessage} key={message} title={message}>{message}</div>
                    ))}
                  </div>
                ) : (
                  <div className="px-1.5 py-1.5 border-t border-border text-[11px]">
                    <div className="font-medium text-[#1D1D1F] truncate" title={uploaderLabel}>
                      {uploaderLabel}
                    </div>
                    {it.caption && (
                      <div className="text-muted-foreground truncate" title={it.caption}>{it.caption}</div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {lightboxIndex >= 0 && (
        <GalleryLightbox
          items={lightboxItems}
          eventName={eventName}
          eventDate={eventDate}
          index={lightboxIndex}
          onIndexChange={(i) => setLightboxId(lightboxItems[i]?.id ?? null)}
          onClose={() => setLightboxId(null)}
          showAlbumInfo={showAlbumControls}
          normaliseAlbumInfo={isEspressoGallery}
        />
      )}


      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#1D1D1F]">
              <TriangleAlert className="h-5 w-5 text-destructive" />
              Delete {visibleSelectedCount} item{visibleSelectedCount === 1 ? '' : 's'}?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {visibleSelectedCount} item{visibleSelectedCount === 1 ? '' : 's'}? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
            <Button variant="secondary" size="sm" onClick={() => setConfirmDelete(false)} disabled={bulkBusy}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={bulkDelete} disabled={bulkBusy}>
              {bulkBusy ? 'Deleting…' : 'Yes, Delete'}
            </Button>
          </DialogFooter>

      </DialogContent>
      </Dialog>
    </div>
  );
};
