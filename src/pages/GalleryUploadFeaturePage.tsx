import { useMediaDeletionPermission } from '@/hooks/useMediaDeletionPermission';
// Feature workspace: Photo & Video Sharing (stage 1 — layout foundation).
import React, { useMemo, useState } from 'react';
import {useSharedGuestbookText} from '@/hooks/useSharedGuestbookText';
import { useNavigate } from 'react-router-dom';
import { usePhotoVideoFeatureWorkspace, type PhotoVideoWorkspaceSelection } from '@/hooks/usePhotoVideoFeatureWorkspace';
import { useToast } from '@/hooks/use-toast';
import { SeoHead } from '@/components/SEO/SeoHead';
import { FeatureWorkspaceLayout } from '@/components/Dashboard/PhotoVideoGallery/FeatureWorkspace/FeatureWorkspaceLayout';
import { FeatureWorkspaceStatePanel } from '@/components/Dashboard/PhotoVideoGallery/FeatureWorkspace/FeatureWorkspaceStatePanel';
import { categoryOf, publicGalleryItems } from '@/lib/mediaPrivacy';
import {GalleryViewManagementSection} from '@/components/Dashboard/PhotoVideoGallery/GalleryViewManagementSection';
import { GalleryUsageCard } from '@/components/Dashboard/PhotoVideoGallery/GalleryUsageCard';
import { GalleryGrid } from '@/components/Dashboard/PhotoVideoGallery/GalleryGrid';
import { GalleryDownloadsCard } from '@/components/Dashboard/PhotoVideoGallery/GalleryDownloadsCard';
import managementStyles from '@/components/Dashboard/PhotoVideoGallery/photoVideoSharingManagement.module.css';
import {MediaRetentionNotice} from '@/components/Dashboard/MediaRetentionNotice';

export const GalleryUploadFeaturePage: React.FC<Partial<PhotoVideoWorkspaceSelection>> = (selection) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { selectedEventId, selectedEvent, selectionStatus, meta, items, loading, error, deleteItem, deleteItems, setModeration, setAlbum, bulkSetAlbum, setGuestFeature, updateBranding } = usePhotoVideoFeatureWorkspace(selection);
  const canDelete = useMediaDeletionPermission(selectedEventId);
  const writtenMemories = useSharedGuestbookText(selectedEventId);
  const sharedMemories = useMemo(() => publicGalleryItems([...items, ...writtenMemories]), [items, writtenMemories]);
  const [saving, setSaving] = useState(false);

  // Keep the photo/video ZIPs separate from the guestbook recordings download.
  const publicItems = useMemo(() => publicGalleryItems(items).filter(item => categoryOf(item) !== 'guestbook_recording' && categoryOf(item) !== 'guestbook_text'), [items]);

  const goBack = () => navigate('/dashboard?tab=photo-video-gallery');

  const handleToggle = async (v: boolean) => {
    setSaving(true);
    try {
      await setGuestFeature('guest_upload_enabled', v);
    } catch (e: any) {
      toast({ title: 'Could not update', description: e?.message || 'Please try again.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <SeoHead title="Photo & Video Sharing | Wedding Waitress" description="Manage the photos and videos shared by your guests." noIndex />
      <FeatureWorkspaceLayout
        hideSelectedEventPanel
        brownOutline
        appearance="photo-video-sharing"
        title="Photo & Video Sharing"
        description="Manage the photos and videos shared by your guests."
        eventName={(selectedEvent as any)?.name}
        eventDate={selectedEvent?.date}
        selectionStatus={selectionStatus}
        enabled={!!meta?.guest_upload_enabled}
        toggleDisabled={saving || !meta}
        onToggle={handleToggle}
        onBack={goBack}
        guestPreviewToken={meta?.primary_token ?? null}
      >
        {selectionStatus !== 'selected' || !meta ? (
        <>
        <div data-sharing-manager-memories className="mb-6 sm:mb-8"><MediaRetentionNotice always dashboardCards /></div>
        <FeatureWorkspaceStatePanel
            state={selectionStatus === 'loading' ? 'loading' : selectionStatus === 'empty' ? 'empty' : 'error'}
            loadingLabel="Loading gallery…"
            emptyLabel="Select an event on the Photo & Video Sharing page to manage photo & video sharing."
            error={error}
          />
        </>
        ) : (
          <div data-sharing-manager-sections className="space-y-6 sm:space-y-8">
          <GalleryViewManagementSection eventId={selectedEventId!} meta={meta} onSave={updateBranding} onToggle={enabled=>setGuestFeature('gallery_view_enabled',enabled)}>
            <div data-sharing-manager-memories><MediaRetentionNotice always dashboardCards /></div>
            <GalleryUsageCard meta={meta} items={publicItems} appearance="espresso-glass" />
            <GalleryDownloadsCard
              items={publicItems}
              eventName={(selectedEvent as any)?.name}
              galleryTitle={meta.gallery_title}
              layout="vertical"
              scopes={['all', 'photos', 'videos']}
              appearance="espresso-glass"
            />
          </GalleryViewManagementSection>

          <GalleryGrid
            items={sharedMemories}
            canDelete={canDelete}
            onDelete={deleteItem}
              onDeleteMany={deleteItems}
            onSetModeration={setModeration}
            onSetAlbum={setAlbum}
            onBulkSetAlbum={bulkSetAlbum}
            eventName={(selectedEvent as any)?.name}
            eventDate={selectedEvent?.date}
            title="Shared Event Memories"
            description="Photos, videos, Digital Guestbook messages and Digital Photo Booth captures."
            hideCardActions
            streamlinedCards
            hideAlbumFeature
            hideStatusShortcuts
            hideApprovedBadges
            dark
            appearance="espresso-glass"
          />
        </div>
        )}
      </FeatureWorkspaceLayout>
    </>
  );
};

export default GalleryUploadFeaturePage;
