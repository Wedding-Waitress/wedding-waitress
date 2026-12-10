import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SignageGalleryModal } from './SignageGalleryModal';
import styles from './SignageGalleryModal.module.css';

const adminState = { isAdmin: false };
const images = Array.from({ length: 355 }, (_, index) => ({
  id: `sign-${index + 1}`,
  name: `Seating sign ${index + 1}`,
  category: index % 2 ? 'Classic' : 'Floral',
  image_url: `https://example.test/master-${index + 1}.jpg`,
  preview_url: `https://example.test/preview-${index + 1}.jpg`,
  thumbnail_url: `https://example.test/thumb-${index + 1}.jpg`,
  sort_order: index,
  created_at: '2026-08-15T00:00:00Z',
  categories: [index % 2 ? 'Classic' : 'Floral'],
}));
let galleryImages = images.slice(0, 4);
const galleryState = { loading: false };
const refetchGallery = vi.fn();
const galleryCategories = [{ name: 'Classic', count: 177 }, { name: 'Floral', count: 178 }];
const notify = vi.fn();
vi.mock('@/lib/signageImageCache', () => ({
  loadSignageImageSize: vi.fn().mockResolvedValue({ width: 1000, height: 1400 }),
  hasLoadedSignageImage: () => false,
  rememberSignageImage: vi.fn(),
}));

vi.mock('@/hooks/useIsAdmin', () => ({
  useIsAdmin: () => ({ isAdmin: adminState.isAdmin }),
}));

vi.mock('@/hooks/useSignageGallery', () => ({
  useSignageGallery: () => ({
    images: galleryImages,
    categoriesWithCounts: galleryCategories,
    loading: galleryState.loading,
    error: null,
    removeImageFromGallery: vi.fn(),
    refetch: refetchGallery,
  }),
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: notify }),
}));

vi.mock('./SignageBulkUploader', () => ({
  SignageBulkUploader: React.forwardRef(() => (
    <section aria-label="Admin upload">
      <label htmlFor="mock-signage-category">Category for this upload</label>
      <input id="mock-signage-category" />
      <button type="button">Choose images</button>
      <button type="button">Upload</button>
    </section>
  )),
}));

describe('Seating Chart Signs Template Library', () => {
  it('mounts more catalogue cards only on demand and searches all designs', async () => {
    galleryImages=images;
    render(<SignageGalleryModal open onOpenChange={vi.fn()} onSelectImage={vi.fn()} />);
    expect(screen.getAllByRole('img')).toHaveLength(32);
    await act(async()=>{await new Promise(resolve=>setTimeout(resolve,80));});
    expect(screen.getAllByRole('img')).toHaveLength(32);
    fireEvent.click(screen.getByRole('button',{name:'Show more templates'}));
    expect(screen.getAllByRole('img')).toHaveLength(64);
    fireEvent.change(screen.getByRole('textbox',{name:'Search sign templates'}),{target:{value:'Seating sign 355'}});
    expect(screen.getByRole('img',{name:'Seating sign 355'})).toBeInTheDocument();
    expect(screen.getAllByRole('img')).toHaveLength(1);
  });

  it('distinguishes no matches from an empty catalogue and restores filters safely',()=>{
   const apply=vi.fn();render(<SignageGalleryModal open onOpenChange={vi.fn()} onSelectImage={apply}/>);
   fireEvent.change(screen.getByRole('textbox',{name:'Search sign templates'}),{target:{value:'NoMatchingTemplateReview'}});
   expect(screen.getByText('No templates match your filters')).toBeInTheDocument();expect(screen.queryByText('No images available yet')).not.toBeInTheDocument();
   expect(screen.getByRole('combobox',{name:'Filter sign templates by category'})).toBeInTheDocument();
   fireEvent.click(screen.getByRole('button',{name:'Clear filters'}));expect(screen.getByRole('textbox',{name:'Search sign templates'})).toHaveValue('');expect(screen.getAllByRole('button',{name:'View'})).toHaveLength(4);expect(apply).not.toHaveBeenCalled();
  });
  it('opens View with the preview asset and visible loading feedback instead of downloading the master', () => {
    render(<SignageGalleryModal open onOpenChange={vi.fn()} onSelectImage={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'View' })[0]);
    const preview = screen.getByRole('img', { name: galleryImages[0].name });
    expect(preview).toHaveAttribute('src', galleryImages[0].preview_url);
    expect(screen.getByRole('status')).toHaveTextContent('Loading image...');
    fireEvent.load(preview);
    expect(screen.queryByText('Loading image...')).not.toBeInTheDocument();
  });

  it('cancels an older apply request when a newer design is selected', async () => {
    const close = vi.fn();
    const completions: Array<(value: boolean) => void> = [];
    const select = vi.fn((_preview: string, _master?: string, _signal?: AbortSignal) => new Promise<boolean>(resolve => completions.push(resolve)));
    render(<SignageGalleryModal open onOpenChange={close} onSelectImage={select} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Select' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Select Template' }));
    expect(screen.getByRole('status')).toHaveTextContent('Applying template...');
    fireEvent.click(screen.getAllByRole('button', { name: 'Select' })[1]);
    expect(select.mock.calls[0][2]?.aborted).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Select Template' }));
    await act(async () => completions[0](true));
    expect(close).not.toHaveBeenCalled();
    await act(async () => completions[1](true));
    expect(close).toHaveBeenCalledWith(false);
    expect(select.mock.calls[1].slice(0, 2)).toEqual([galleryImages[1].preview_url, galleryImages[1].image_url]);
  });
  beforeEach(() => {
    adminState.isAdmin = false;
    galleryImages = images.slice(0, 4);
    galleryState.loading = false;
  });

  it('keeps the signage route renderable while the closed library catalogue is loading', () => {
    galleryState.loading = true;

    render(<SignageGalleryModal open={false} onOpenChange={vi.fn()} onSelectImage={vi.fn()} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('preserves the supplied catalogue and applies a selected template through the sticky action bar', async () => {
    const onSelectImage = vi.fn();
    render(<SignageGalleryModal open onOpenChange={vi.fn()} onSelectImage={onSelectImage} />);

    expect(images).toHaveLength(355);
    expect(screen.getByRole('heading', { name: /Seating Chart Signs Template Library/i })).toHaveTextContent('4 Total Designs');
    expect(screen.getByPlaceholderText('Search templates by name')).toBeInTheDocument();
    expect(screen.getAllByRole('img')).toHaveLength(4);
    expect(screen.queryByRole('button', { name: /Admin Upload/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Categorize/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Delete/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Select' })[0]);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Select Template' })));
    expect(onSelectImage).toHaveBeenCalledWith(galleryImages[0].preview_url, galleryImages[0].image_url, expect.any(AbortSignal));
  });

  it('keeps owner/admin controls visible and the upload area expandable', () => {
    adminState.isAdmin = true;
    render(<SignageGalleryModal open onOpenChange={vi.fn()} onSelectImage={vi.fn()} />);

    const upload = screen.getByRole('button', { name: 'Admin Upload' });
    fireEvent.click(upload);
    expect(screen.getByRole('button', { name: 'Admin Upload' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Admin upload' })).toBeInTheDocument();
    expect(screen.getByLabelText('Category for this upload')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose images' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Upload' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bulk Upload' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Single Upload' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Categorize' })).toHaveLength(4);
    expect(screen.getAllByRole('button', { name: 'Delete' })).toHaveLength(4);
  });

  it('uses the isolated light responsive library grid and persistent footer controls', () => {
    render(<SignageGalleryModal open onOpenChange={vi.fn()} onSelectImage={vi.fn()} />);

    expect(screen.getByTestId('signage-template-grid')).toHaveClass(styles.templateGrid);
    const close = screen.getByRole('button', { name: 'Close' });
    const select = screen.getByRole('button', { name: 'Select Template' });
    expect(select.compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(select).toBeDisabled();
  });

  it('defines the requested responsive column counts without changing card geometry', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/components/Dashboard/Signage/SignageGalleryModal.module.css'),
      'utf8',
    );
    expect(source).toMatch(/min-width:\s*420px[\s\S]*repeat\(2,/);
    expect(source).toMatch(/min-width:\s*700px[\s\S]*repeat\(3,/);
    expect(source).toMatch(/min-width:\s*900px[\s\S]*repeat\(4,/);
    expect(source).toMatch(/min-width:\s*1180px[\s\S]*repeat\(6,/);
    expect(source).toMatch(/min-width:\s*1800px[\s\S]*repeat\(8,/);
  });
});
  if (process.env.SIGNAGE_PERF === '1') it.each([1440, 768, 390])('profiles the 355-design admin library at %ipx', async width => {
    adminState.isAdmin = true;
    galleryImages = images;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    const start = performance.now();
    const view = render(<SignageGalleryModal open onOpenChange={vi.fn()} onSelectImage={vi.fn()} />);
    const openMs = performance.now() - start;
    expect(view.container.ownerDocument.querySelectorAll('img[alt^="Seating sign"]')).toHaveLength(32);
    const select = screen.getAllByRole('button', { name: 'Select' })[0];
    const selectionStart = performance.now(); fireEvent.click(select);
    const selectMs = performance.now() - selectionStart;
    const viewButton = screen.getAllByRole('button', { name: 'View' })[0];
    const viewStart = performance.now(); fireEvent.click(viewButton);
    const viewMs = performance.now() - viewStart;
    process.stdout.write(JSON.stringify({ width, openMs, selectMs, viewMs }) + '\n');
    view.unmount();
  }, 30_000);
