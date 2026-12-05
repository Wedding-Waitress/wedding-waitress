import {publicRunSheetDemoRows,publicRunSheetDemoSources} from '@/i18n/publicRunSheetDemoCopy';
import { publicLiveViewCardRows } from '@/i18n/publicLiveViewCardCopy';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { RefreshedPlanningProductPage, type RefreshedPlanningProductId } from './RefreshedPlanningProductPage';
import { productById } from '@/content/publicProducts';
import { relevantEventIdsByProduct } from '@/content/publicEventTypes';
import { publicBudgetPageRows as publicBudgetRefreshRows } from '@/i18n/publicBudgetPageCopy';

vi.mock('./Header', () => ({ Header: () => null }));
vi.mock('./PublicFooter', () => ({ PublicFooter: () => null }));
vi.mock('@/components/ui/CookieBanner', () => ({ CookieBanner: () => null }));
vi.mock('@/components/SEO/SeoHead', () => ({ SeoHead: () => null }));
vi.mock('@/components/auth/AuthGatedCtaLink', () => ({ AuthGatedCtaLink: ({children,className}: {children:React.ReactNode;className?:string}) => <button className={className}>{children}</button> }));
afterEach(cleanup);
async function page(productId: RefreshedPlanningProductId, language='en') {
  const instance = createInstance();
  await instance.init({ lng:language,resources:{},initImmediate:false });
  return render(<I18nextProvider i18n={instance}><MemoryRouter><RefreshedPlanningProductPage productId={productId}/></MemoryRouter></I18nextProvider>);
}
it.each(['event-budget-planner','tables','guest-list','floor-plan','live-slideshow','invitations-cards','seating-chart-signs','name-place-cards','individual-table-charts','full-seating-chart','dietary-requirements','dj-mc-questionnaire','running-sheet'] as const)('preserves %s copy, demo photography, card order and destinations', async id => {
  const {container}=await page(id);
  const product=productById(id)!;
  expect(screen.getByRole('heading',{level:1})).toHaveTextContent(id==='event-budget-planner'?'Budget Planner':product.h1);
  expect(container.querySelector('#product-demo img')).toHaveAttribute('src',id==='dj-mc-questionnaire'?'/images/planning-products/dj-reception-real-1600.webp':id==='running-sheet'?'/images/planning-products/run-planning-real-1600.webp':product.image);
  expect(within(container.querySelector('#product-demo') as HTMLElement).getByText(id === 'running-sheet' ? publicRunSheetDemoSources[1] : product.demonstration)).toBeInTheDocument();
  const benefits=container.querySelector('[data-planning-card-grid="benefits"]') as HTMLElement;
  expect(within(benefits).getAllByRole('heading').slice(0,product.benefits.length).map(h=>h.textContent)).toEqual(product.benefits.map(b=>b.title));
  for(const benefit of product.benefits)expect(within(benefits).getByText(benefit.text)).toBeInTheDocument();
  const related=container.querySelector('[data-planning-card-grid="related"]') as HTMLElement;
  expect(within(related).getAllByRole('link').map(a=>a.getAttribute('href'))).toEqual(product.related.map(key=>productById(key)!.path));
  const workflow=container.querySelector('[data-planning-card-grid="workflow"]') as HTMLElement;
  expect(workflow.children).toHaveLength(relevantEventIdsByProduct[id].length);
  expect(within(workflow).getAllByRole('heading')[0]).toHaveTextContent('Weddings');
  for(const img of container.querySelectorAll('.ww-refreshed-card-media img'))expect(existsSync('public'+img.getAttribute('src'))).toBe(true);
  const trial=container.querySelector('.ww-my-events-final-cta p')!;
  expect(trial.textContent).toBe('Try Wedding Waitress free for seven days with up to 20 guests. No credit card required.');
  expect(trial.querySelectorAll('span')).toHaveLength(2);
});
it.each(Object.keys(publicBudgetRefreshRows))('renders the Budget Planner hero title in %s',async lang=>{
  await page('event-budget-planner',lang);
  expect(screen.getByRole('heading',{level:1})).toHaveTextContent(publicBudgetRefreshRows[lang][0]);
  expect(screen.getByRole('heading',{name:publicBudgetRefreshRows[lang][1],exact:true})).toBeInTheDocument();
});

it('limits the gallery mockup to the middle Photo & Video Sharing benefit',async()=>{const{container}=await page('photo-video-sharing');const imgs=[...container.querySelectorAll('[data-planning-card-grid="benefits"] img')];expect(imgs.map(i=>i.getAttribute('src'))).toEqual(['/images/planning-products/guest-uploads-960.webp','/images/photo-video-supplied/photo_video_guest_gallery_iphone-960.webp','/images/planning-products/shared-moments-960.webp']);expect(container.querySelectorAll('.ww-gallery-phone-media')).toHaveLength(1);});

it.each(Object.keys(publicLiveViewCardRows))('adds the fourth Live View card only to Slideshow benefits in %s',async lang=>{const{container}=await page('live-slideshow',lang);const grid=container.querySelector('[data-planning-card-grid="benefits"]')!;expect(grid.children).toHaveLength(4);const last=grid.lastElementChild as HTMLElement;expect(within(last).getByRole('heading')).toHaveTextContent(publicLiveViewCardRows[lang][0]);expect(within(last).getByText(publicLiveViewCardRows[lang][1])).toBeInTheDocument();expect(last.querySelector('img')).toHaveAttribute('src','/images/planning-products/guest-moments-live-view-960.webp');});

it.each(Object.keys(publicRunSheetDemoRows))('renders the requested Run Sheet introduction above its photo in %s',async lang=>{const{container}=await page('running-sheet',lang);const demo=container.querySelector('#product-demo')!;const heading=within(demo as HTMLElement).getByRole('heading',{level:2});expect(heading.textContent).toBe(publicRunSheetDemoRows[lang][0]);expect(within(demo as HTMLElement).getByText(publicRunSheetDemoRows[lang][1])).toBeInTheDocument();expect(heading.compareDocumentPosition(demo.querySelector('img')!)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();});
