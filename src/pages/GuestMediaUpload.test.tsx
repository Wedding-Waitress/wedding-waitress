import commonCopy from '@/i18n/locales/en/common.json';
vi.mock('react-i18next',()=>({useTranslation:()=>({t:(key:string)=>key.split('.').reduce((v:any,k)=>v?.[k],commonCopy)||key})}));
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { UploadProgress } from '@/hooks/useGuestMediaUpload';
import type { ValidationResult } from '@/lib/mediaValidation';
import publicUploadStyles from './guestMediaUpload.module.css';
import { GuestMediaUpload } from './GuestMediaUpload';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  uploadFiles: vi.fn(),
  reset: vi.fn(),
  validateFile: vi.fn(),
  uploadState: {
    progress: [] as UploadProgress[],
    uploading: false,
  },
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: mocks.rpc },
}));

vi.mock('@/hooks/useGuestMediaUpload', () => ({
  useGuestMediaUpload: () => ({
    uploadFiles: mocks.uploadFiles,
    progress: mocks.uploadState.progress,
    uploading: mocks.uploadState.uploading,
    reset: mocks.reset,
  }),
}));

vi.mock('@/lib/mediaValidation', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/mediaValidation')>();
  return { ...actual, validateFile: mocks.validateFile };
});

vi.mock('@/components/SEO/SeoHead', () => ({ SeoHead: () => null }));
vi.mock('@/components/Dashboard/PhotoVideoGallery/GuestBrowseGallery', () => ({
  GuestBrowseGallery: () => <div data-testid="guest-gallery" />,
}));
vi.mock('@/components/Dashboard/PhotoVideoGallery/GuestGuestbookTab', () => ({
  GuestGuestbookTab: ({ onBackToApp }: { onBackToApp: () => void }) => {
    const [draft, setDraft] = React.useState('');
    return <div data-testid="guestbook"><input aria-label="Guestbook draft" value={draft} onChange={event => setDraft(event.target.value)} /><button onClick={onBackToApp}>Back to App</button></div>;
  },
}));
vi.mock('@/components/Dashboard/PhotoVideoGallery/GalleryFooterLogo', () => ({
  GalleryFooterLogo: ({ className = '', tone = 'white' }: { className?: string; tone?: string }) => (
    <img alt="Wedding Waitress" className={className} data-logo-tone={tone} />
  ),
}));

const gallery = {
  gallery_id: 'gallery-1',
  event_id: 'event-1',
  event_name: "Jason & Linda's Wedding",
  event_date: '2026-12-20',
  is_open: true,
  partner1_name: 'Jason',
  partner2_name: 'Linda',
  max_photos: 500,
  max_videos: 50,
  max_video_bytes: 600 * 1024 * 1024,
  max_video_duration_sec: 180,
  max_photo_bytes: 25 * 1024 * 1024,
  allowed_photo_mimes: ['image/jpeg', 'image/png', 'image/webp'],
  allowed_video_mimes: ['video/mp4', 'video/quicktime'],
  gallery_title: null,
  welcome_message: null,
  show_event_date: true,
  password_required: false,
  theme_color: '#967A59',
  background_style: 'cream',
  cover_image_url: null,
  logo_image_url: null,
  show_branding: true,
  video_guestbook_enabled: true,
  guest_upload_enabled: true,
  gallery_view_enabled: true,
  guestbook_text_enabled: true,
  photo_booth_enabled: true,
};

const usage = {
  photos_used: 2,
  videos_used: 1,
  bytes_used: 1024,
  max_photos: 500,
  max_videos: 50,
  max_total_bytes: 10 * 1024 * 1024 * 1024,
};

const validated = (file: File): ValidationResult => ({
  file,
  fileName: file.name,
  kind: 'photo',
  mime: file.type,
  mimeInferred: false,
  size: file.size,
  duration: null,
  durationUnknown: false,
  ok: true,
});

const renderPage = () => render(
  <MemoryRouter initialEntries={['/gallery/public-token']}>
    <Routes>
      <Route path="/gallery/:token" element={<GuestMediaUpload />} />
    </Routes>
  </MemoryRouter>,
);

async function chooseMedia(container: HTMLElement, files: File[]) {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  expect(input).toBeInTheDocument();
  await waitFor(() => expect(input).toBeEnabled());
  const validationCallsBeforeSelection = mocks.validateFile.mock.calls.length;
  fireEvent.change(input, { target: { files } });
  await waitFor(() => expect(mocks.validateFile).toHaveBeenCalledTimes(validationCallsBeforeSelection + files.length));
  await screen.findByText(files[files.length - 1].name);
}

describe('guest-facing Photo & Video Sharing Upload experience', () => {
  it('does not replace the Gallery with a receipt when an upload finishes in the background', async () => {
    const view = renderPage();
    await screen.findByRole('heading', { name: gallery.event_name, level: 1 });
    mocks.uploadState.uploading = true;
    mocks.uploadState.progress = [{ fileName: 'background.jpg', status: 'uploading', percent: 50 }];
    const app = <MemoryRouter initialEntries={['/gallery/public-token']}><Routes><Route path="/gallery/:token" element={<GuestMediaUpload />} /></Routes></MemoryRouter>;
    view.rerender(app);
    fireEvent.click(screen.getByRole('button', { name: 'Gallery' }));
    expect(screen.getByTestId('guest-gallery')).toBeVisible();
    mocks.uploadState.uploading = false;
    mocks.uploadState.progress = [{ fileName: 'background.jpg', status: 'done', percent: 100 }];
    view.rerender(app);
    await waitFor(() => expect(screen.getByTestId('guest-gallery')).toBeVisible());
    expect(screen.queryByRole('button', { name: 'Share More Photos or Videos' })).not.toBeInTheDocument();
  });
  it('offers a working retry after an initial server error instead of spinning indefinitely', async () => {
    let failed = true;
    mocks.rpc.mockImplementation(async (name: string) => {
      if (name === 'get_event_media_gallery_public') return failed ? { data: null, error: { code: 'P0001' } } : { data: [gallery], error: null };
      return { data: [usage], error: null };
    });
    renderPage();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    failed = false;
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByRole('heading', { name: gallery.event_name, level: 1 })).toBeInTheDocument();
  });
  it('hides the disabled Guestbook and its form while retaining other guest features',async()=>{
    mocks.rpc.mockImplementation(async(name:string)=>({data:name==='get_event_media_gallery_public'?[{...gallery,guestbook_text_enabled:false,video_guestbook_enabled:false}]:name==='get_event_media_gallery_usage_public'?[usage]:null,error:null}));
    const {container}=renderPage();await screen.findByRole('heading',{name:gallery.event_name,level:1});
    expect(within(container.querySelector('[data-public-upload-navigation]') as HTMLElement).queryByRole('button',{name:'Guestbook'})).not.toBeInTheDocument();
    expect(screen.queryByTestId('guestbook')).not.toBeInTheDocument();
  });
  it.each([true])('keeps an enabled Guestbook available and returns to the app start (%s)', async enabled => {
    mocks.rpc.mockImplementation(async (name: string) => {
      if (name === 'get_event_media_gallery_public') return { data: [{ ...gallery, guestbook_text_enabled: enabled, video_guestbook_enabled: enabled }], error: null };
      if (name === 'get_event_media_gallery_usage_public') return { data: [usage], error: null };
      return { data: null, error: null };
    });
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    try {
      const { container } = renderPage();
      await screen.findByRole('heading', { name: gallery.event_name, level: 1 });
      const nav = within(container.querySelector('[data-public-upload-navigation]') as HTMLElement);
      fireEvent.click(nav.getByRole('button', { name: 'Guestbook' }));
      fireEvent.change(screen.getByLabelText('Guestbook draft'), { target: { value: 'Unfinished message' } });
      sessionStorage.setItem('gallery-uploader-name:public-token', 'Same Guest');
      fireEvent.click(screen.getByRole('button', { name: 'Back to App' }));
      expect(screen.getByTestId('guestbook')).not.toBeVisible();
      expect(nav.getByRole('button', { name: 'Upload' })).toHaveAttribute('aria-current', 'page');
      expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
      expect(sessionStorage.getItem('gallery-uploader-name:public-token')).toBe('Same Guest');
      fireEvent.click(nav.getByRole('button', { name: 'Guestbook' }));
      expect(screen.getByLabelText('Guestbook draft')).toHaveValue('Unfinished message');
    } finally { scroll.mockRestore(); }
  });
  beforeEach(() => {
    sessionStorage.clear(); window.localStorage.clear();
    mocks.rpc.mockReset();
    mocks.uploadFiles.mockReset().mockResolvedValue(undefined);
    mocks.reset.mockReset();
    mocks.validateFile.mockReset().mockImplementation(async (file: File, _limits: unknown, onStage?: (stage: string) => void) => {
      onStage?.('ready');
      return validated(file);
    });
    mocks.uploadState.progress = [];
    mocks.uploadState.uploading = false;
    mocks.rpc.mockImplementation(async (name: string) => {
      if (name === 'get_event_media_gallery_public') return { data: [gallery], error: null };
      if (name === 'get_event_media_gallery_usage_public') return { data: [usage], error: null };
      return { data: null, error: null };
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders the guest page before a slow capacity check and leaves Gallery usable', async () => {
    let finishUsage!: (result: {data: typeof usage[]; error: null}) => void;
    const deferredUsage = new Promise<{data: typeof usage[]; error: null}>(resolve => { finishUsage = resolve; });
    mocks.rpc.mockImplementation((name: string) => name === 'get_event_media_gallery_usage_public'
      ? deferredUsage : Promise.resolve({ data: [gallery], error: null }));
    const {container} = renderPage();
    expect(await screen.findByRole('heading', { name: gallery.event_name, level: 1 })).toBeVisible();
    expect(container.querySelector('input[type=file]')).toBeDisabled();
    const nav = within(container.querySelector('[data-public-upload-navigation]') as HTMLElement);
    fireEvent.click(nav.getByRole('button', { name: 'Gallery' }));
    expect(screen.getByTestId('guest-gallery')).toBeVisible();
    await act(async () => { finishUsage({ data: [usage], error: null }); });
  });

  it.each(['photo', 'video'] as const)('keeps the other media kind available when the %s limit is reached', async kind => {
    const full = { ...usage, ...(kind === 'photo' ? { photos_used: usage.max_photos } : { videos_used: usage.max_videos }) };
    mocks.rpc.mockImplementation(async (name: string) => ({data: name === 'get_event_media_gallery_public' ? [gallery] : [full], error: null}));
    mocks.validateFile.mockImplementation(async (file: File) => ({ ...validated(file), kind: file.type.startsWith('image/') ? 'photo' : 'video' }));
    const {container} = renderPage();
    const remaining = kind === 'photo' ? 'videos' : 'photos';
    expect(await screen.findByText('You can still share ' + remaining + '.')).toBeVisible();
    const input = container.querySelector('input[type=file]') as HTMLInputElement;
    expect(input).toBeEnabled();
    expect(input.accept).toContain(kind === 'photo' ? 'video/mp4' : 'image/jpeg');
    expect(input.accept).not.toContain(kind === 'photo' ? 'image/jpeg' : 'video/mp4');
    const photo = new File(['fixture'], 'sample.jpg', {type:'image/jpeg'});
    const video = new File(['fixture'], 'sample.mp4', {type:'video/mp4'});
    await chooseMedia(container, [photo, video]);
    expect(screen.getAllByText('The ' + kind + ' limit has been reached.')).toHaveLength(2);
    fireEvent.change(screen.getByLabelText(/Please Add Your Full Name First/), {target:{value:'Fixture Guest'}});
    fireEvent.click(screen.getByRole('button', {name:'Share 1 Photo or Video'}));
    await waitFor(() => expect(mocks.uploadFiles).toHaveBeenCalledOnce());
    const submitted = mocks.uploadFiles.mock.calls[0][0] as ValidationResult[];
    expect(submitted.filter(file => file.ok).map(file => file.kind)).toEqual([kind === 'photo' ? 'video' : 'photo']);
  });

  it('blocks the whole picker when the total storage limit is reached', async () => {
    mocks.rpc.mockImplementation(async (name: string) => ({ data: name === 'get_event_media_gallery_public' ? [gallery] : [{...usage, bytes_used: usage.max_total_bytes}], error: null }));
    const {container} = renderPage();
    expect(await screen.findByRole('button', {name:'Gallery full'})).toBeDisabled();
    expect(container.querySelector('input[type=file]')).toBeDisabled();
  });

  it('prepares at most two files together, preserves selection order and retains individual failures', async () => {
    const files = ['first.jpg','second.jpg','unreadable.jpg'].map(name=>new File(['fixture'],name,{type:'image/jpeg'}));
    const pending: Array<{resolve:(value:ValidationResult)=>void;reject:(error:Error)=>void}> = [];
    mocks.validateFile.mockImplementation(()=>new Promise<ValidationResult>((resolve,reject)=>{pending.push({resolve,reject});}));
    const {container}=renderPage();await screen.findByRole('heading',{name:gallery.event_name,level:1});
    fireEvent.change(container.querySelector('input[type="file"]')!,{target:{files}});
    await waitFor(()=>expect(mocks.validateFile).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('button',{name:/^Share .*Photo/})).toBeDisabled();
    await act(async()=>{pending[1].resolve(validated(files[1]));});
    await waitFor(()=>expect(mocks.validateFile).toHaveBeenCalledTimes(3));
    expect(screen.queryByRole('button', { name: 'Remove second.jpg' })).not.toBeInTheDocument();
    expect(screen.getByRole('button',{name:/^Share .*Photo/})).toBeDisabled();
    await act(async()=>{pending[2].reject(new Error('Unreadable device file'));pending[0].resolve(validated(files[0]));});
    await waitFor(()=>expect(screen.getByRole('button',{name:/^Share .*Photo/})).toBeEnabled());
    fireEvent.change(screen.getByLabelText(/Please Add Your Full Name First/),{target:{value:'Fixture Guest'}});
    fireEvent.click(screen.getByRole('button',{name:/^Share .*Photo/}));
    await waitFor(()=>expect(mocks.uploadFiles).toHaveBeenCalledOnce());
    const submitted=mocks.uploadFiles.mock.calls[0][0] as ValidationResult[];
    expect(submitted.map(file=>file.fileName)).toEqual(files.map(file=>file.name));
    expect(submitted.map(file=>file.ok)).toEqual([true,true,false]);
    expect(submitted[2].reason).toBe('file_unreadable');
  });

  it('keeps the approved hero and compact four-tab geometry while scoping the new glass form', async () => {
    const { container } = renderPage();

    expect(await screen.findByRole('heading', { name: gallery.event_name, level: 1 })).toHaveClass('text-2xl', 'sm:text-3xl');
    expect(screen.getByRole('img', { name: 'Create and Share the Memories' })).toHaveClass(
      'w-full',
      'h-full',
      'object-contain',
    );
    expect(screen.queryByText('Help us capture every memory from today')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Upload Photos & Videos' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Scroll to explore' })).not.toBeInTheDocument();
    expect(container.querySelector('#gallery-explore')).toHaveStyle({ backgroundColor: '#000000' });

    const navigation = container.querySelector('[data-public-upload-navigation]');
    expect(navigation).toHaveClass(publicUploadStyles.navigationShell, 'flex-nowrap', 'w-full', 'overflow-hidden');
    const tabNames = ['Upload', 'Gallery', 'Guestbook', 'Photo Booth'];
    tabNames.forEach(name => expect(within(navigation as HTMLElement).getByRole('button', { name })).toBeVisible());
    const activeTab = within(navigation as HTMLElement).getByRole('button', { name: 'Upload' });
    expect(activeTab).toHaveAttribute('aria-current', 'page');
    expect(activeTab).toHaveClass('min-w-0', 'min-h-[56px]', publicUploadStyles.navigationTabActive);
    ['Gallery', 'Guestbook', 'Photo Booth'].forEach(name => {
      expect(within(navigation as HTMLElement).getByRole('button', { name })).toHaveClass(
        publicUploadStyles.navigationTabInactive,
      );
    });

    const panel = container.querySelector('[data-public-upload-surface="form"]');
    expect(panel).toHaveClass(publicUploadStyles.uploadPanel);
    expect(panel?.tagName).toBe('SECTION');
    expect(panel).not.toHaveClass('ww-box', 'bg-white', 'text-foreground');
    expect(screen.getByRole('button', { name: 'Choose Photos or Videos' })).toHaveClass(publicUploadStyles.secondaryAction);
    expect(screen.getByRole('button', { name: 'Share Photos or Videos' })).toHaveClass(publicUploadStyles.primaryAction);
    expect(screen.getByRole('button', { name: 'Share Photos or Videos' })).toBeDisabled();
    expect(screen.queryByText('Choose files')).not.toBeInTheDocument();

    expect(screen.queryByLabelText(/Album/)).toBeNull();
  });

  it('keeps one continuous segmented navigation shell with exactly one moving active capsule', async () => {
    const { container } = renderPage();
    await screen.findByRole('heading', { name: gallery.event_name });

    const navigation = container.querySelector('[data-public-upload-navigation]') as HTMLElement;
    expect(navigation).toHaveClass(publicUploadStyles.navigationShell, 'flex-nowrap', 'overflow-hidden');

    const tabNames = ['Upload', 'Gallery', 'Guestbook', 'Photo Booth'];
    for (const selectedName of tabNames) {
      fireEvent.click(within(navigation).getByRole('button', { name: selectedName }));
      await waitFor(() => {
        const tabs = tabNames.map(name => within(navigation).getByRole('button', { name }));
        const activeTabs = tabs.filter(tab => tab.getAttribute('aria-current') === 'page');
        expect(activeTabs).toHaveLength(1);
        expect(activeTabs[0]).toHaveAccessibleName(selectedName);
        expect(activeTabs[0]).toHaveClass(publicUploadStyles.navigationTabActive);
        tabs.filter(tab => tab !== activeTabs[0]).forEach(tab => {
          expect(tab).toHaveClass(publicUploadStyles.navigationTabInactive);
          expect(tab).not.toHaveAttribute('aria-current');
        });
      });
    }

    const css = fs.readFileSync(path.join(process.cwd(), 'src/pages/guestMediaUpload.module.css'), 'utf8');
    const inactiveBlock = css.match(/\.navigationTabInactive\s*\{([\s\S]*?)\}/)?.[1] ?? '';
    expect(inactiveBlock).toMatch(/border:\s*0/);
    expect(inactiveBlock).toMatch(/background:\s*transparent/);
    expect(inactiveBlock).toMatch(/box-shadow:\s*none/);
    expect(css).toMatch(/\.navigationTabActive[\s\S]*linear-gradient\(180deg, rgba\(105, 59, 42, 0\.94\)[\s\S]*inset 0 0 0 1px rgba\(231, 185, 129, 0\.48\)/);
  });

  it('uses singular and plural photo-or-video wording and preserves album submission and removal', async () => {
    const { container } = renderPage();
    await screen.findByRole('heading', { name: gallery.event_name });
    fireEvent.change(screen.getByLabelText(/Please Add Your Full Name First/), { target: { value: 'Ken Wilson' } });

    const longName = 'a-very-long-mobile-wedding-memory-filename-that-must-not-overflow.jpg';
    await chooseMedia(container, [new File(['one'], longName, { type: 'image/jpeg' })]);
    expect(screen.getByRole('button', { name: 'Share 1 Photo or Video' })).toBeEnabled();
    expect(screen.getByText(longName)).toHaveClass('truncate', publicUploadStyles.fileName);
    expect(screen.getByRole('button', { name: `Remove ${longName}` })).toHaveClass(publicUploadStyles.removeControl);

    fireEvent.click(screen.getByRole('button', { name: 'Share 1 Photo or Video' }));
    await waitFor(() => expect(mocks.uploadFiles).toHaveBeenCalledWith(
      expect.arrayContaining([expect.objectContaining({ fileName: longName, ok: true })]),
      expect.objectContaining({ token: 'public-token', uploaderName: 'Ken Wilson', album: 'Other' }),
    ));

    const more = [2, 3, 4].map(n => new File([String(n)], `memory-${n}.jpg`, { type: 'image/jpeg' }));
    await chooseMedia(container, more);
    expect(screen.getByRole('button', { name: 'Share 4 Photos or Videos' })).toBeEnabled();
    expect(screen.queryByText(/Share 4 files/i)).not.toBeInTheDocument();
  });

  it('uses the shared green for each calculated progress fill and retains the existing track', async () => {
    const view = renderPage();
    await screen.findByRole('heading', { name: gallery.event_name });
    const file = new File(['photo'], 'uploading.jpg', { type: 'image/jpeg' });
    await chooseMedia(view.container, [file]);
    mocks.uploadState.uploading = true;
    mocks.uploadState.progress = [{ file, fileName: file.name, status: 'uploading', percent: 64 }];
    view.rerender(<MemoryRouter initialEntries={['/gallery/public-token']}><Routes><Route path='/gallery/:token' element={<GuestMediaUpload />} /></Routes></MemoryRouter>);

    expect(screen.getByRole('button', { name: 'Uploading…' })).toBeDisabled();
    const progressbar = screen.getByRole('progressbar', { name: 'Uploading uploading.jpg' });
    expect(progressbar).toHaveClass(publicUploadStyles.progressFill);
    expect(progressbar).toHaveStyle({ width: '64%' });
    expect(progressbar).toHaveAttribute('aria-valuenow', '64');
    expect(progressbar.parentElement).toHaveClass('h-1.5', 'bg-muted', 'overflow-hidden');
  });

  it('renders the successful Upload confirmation as dark glass with preserved dynamic content and actions', async () => {
    sessionStorage.setItem('gallery-uploader-name:public-token', 'Ken Wilson');
    mocks.uploadState.progress = [1, 2, 3, 4].map(n => ({
      fileName: `memory-${n}.jpg`,
      status: 'done' as const,
      percent: 100,
    }));

    const { container } = renderPage();
    expect(await screen.findByRole('heading', { name: 'Thank you, Ken!' })).toHaveClass(publicUploadStyles.successHeading);
    const panel = container.querySelector('[data-public-upload-surface="success"]');
    expect(panel).toHaveClass(publicUploadStyles.successPanel);
    expect(screen.getByText((_, element) => (
      element?.tagName === 'SPAN' && element.textContent === '4 photos or videos uploaded successfully'
    ))).toBeInTheDocument();
    expect(screen.getByText(/with Jason & Linda/i)).toBeInTheDocument();
    expect(screen.getByText(/With love from Jason & Linda/i)).toHaveClass(publicUploadStyles.successLove);

    const shareMore = screen.getByRole('button', { name: 'Share More Photos or Videos' });
    expect(shareMore).toHaveClass(publicUploadStyles.successPrimaryAction);
    expect(screen.getByRole('button', { name: 'Back to start' })).toHaveClass(publicUploadStyles.successSecondaryAction);
    expect(screen.getByRole('img', { name: 'Wedding Waitress' })).toHaveAttribute('data-logo-tone', 'brown');

    fireEvent.click(shareMore);
    await waitFor(() => expect(container.querySelector('[data-public-upload-surface="form"]')).toBeInTheDocument());
    expect(mocks.reset).toHaveBeenCalledTimes(1);
  });

  it('defines espresso surfaces, accessible interaction modes and reduced-motion-safe progress without changing global styles', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'src/pages/guestMediaUpload.module.css'), 'utf8');
    const page = fs.readFileSync(path.join(process.cwd(), 'src/pages/GuestMediaUpload.tsx'), 'utf8');

    expect(css).toMatch(/\.uploadPanel\.uploadPanel,[\s\S]*\.successPanel\.successPanel/);
    expect(css).toContain('border: 1px solid rgba(201, 151, 93, 0.38) !important');
    expect(css).toContain('linear-gradient(180deg, rgba(101, 57, 40, 0.72) 0%, rgba(42, 23, 17, 0.76) 100%)');
    expect(css).toMatch(/\.progressFill[\s\S]*background-color:\s*#22c55e\s*!important/);
    expect(css).toMatch(/\.heroUploadAction\.heroUploadAction[\s\S]*color:\s*#fff\s*!important[\s\S]*linear-gradient\(180deg, rgba\(77, 43, 31, 0\.92\)/);
    expect(css).toMatch(/\.navigationTabActive[\s\S]*color:\s*#fff[\s\S]*linear-gradient\(180deg, rgba\(105, 59, 42, 0\.94\)/);
    expect(css).toMatch(/\.navigationTabInactive[\s\S]*color:\s*#ffffff/);
    expect(css).toMatch(/\.primaryAction:disabled[\s\S]*background-color:\s*#22c55e\s*!important/);
    expect(css).toMatch(/@media \(hover: hover\) and \(pointer: fine\)[\s\S]*\.secondaryAction:hover[\s\S]*\.primaryAction:hover/);
    expect(css).toMatch(/@media \(hover: none\), \(pointer: coarse\)[\s\S]*\.navigationTab:active/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*\.progressFill[\s\S]*transition:\s*none\s*!important/);
    expect(page).toContain("const DEFAULT_HERO_BG = '/default-hero-bg.png'");
    expect(page).toContain('publicUploadStyles.headerArtwork');
    expect(css).toContain('--gallery-artwork-size: 80vw');
    expect(page).toContain('className="mt-3 text-2xl sm:text-3xl font-semibold leading-[1.1] tracking-tight text-white"');
    expect(page).not.toContain('shadow-xl ${publicUploadStyles.heroUploadAction}');
    expect(page).toContain('<div id="gallery-explore" className="px-4 pt-1 pb-6 scroll-mt-4" style={{ backgroundColor: \'#000000\' }}>');
    expect(page).toContain("reasonText: 'Photo or video could not be loaded from device/iCloud'");
    expect(page).not.toContain("reasonText: 'File could not be loaded from device/iCloud'");
  });
});
