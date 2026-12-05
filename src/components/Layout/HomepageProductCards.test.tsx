import React from 'react';
import fs from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it } from 'vitest';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { HomepageProductCards } from './HomepageProductCards';
import { homepageProducts } from '@/content/homepageProducts';
import { publicHomepageUpdateSources, publicHomepageUpdateRows } from '@/i18n/publicHomepageUpdateCopy';
import { publicHomepageFeatureSources, publicHomepageFeatureRows } from '@/i18n/publicHomepageFeatureCopy';
import { PublicCopy } from '@/i18n/PublicCopy';

afterEach(cleanup);
const Location = () => { const location = useLocation(); return <output data-testid="destination">{location.pathname + location.hash}</output>; };
it('keeps the requested reading order and two non-interactive Coming Soon positions', () => {
  const { container } = render(<MemoryRouter><HomepageProductCards /></MemoryRouter>);
  expect(screen.getAllByRole('heading', { level: 3 }).map(h => h.textContent)).toEqual([
    'My Events', 'Budget Planner', 'Tables', 'Guest List & RSVP',
    'Ceremony Floor Plan', 'Reception Floor Plan', 'QR Code Seating Chart', 'Live Slideshow',
    'Invitations', 'Save the Date and Cards', 'Name Place Cards', 'Photo & Video Sharing',
    'Digital Guestbook', 'Digital Audio & Video Guestbook', 'Digital Photo Booth', 'Seating Chart Sign',
    'Individual Table Charts', 'Full Seating Chart', 'Dietary Requirements', 'DJ & MC Questionnaire',
    'Run Sheet', 'Group Photo List', 'Coming Soon', 'Coming Soon',
  ]);
  expect(screen.getAllByRole('link')).toHaveLength(22);
  const placeholders = container.querySelectorAll('[data-homepage-coming-soon]');
  expect(placeholders).toHaveLength(2);
  placeholders.forEach(card => expect(card.querySelector('a,button,[tabindex],[role="button"]')).toBeNull());
  expect(within(container.querySelector('[data-homepage-product="digital-guestbook"]') as HTMLElement).getByText(/written messages/)).toBeInTheDocument();
  expect(within(container.querySelector('[data-homepage-product="recorded-guestbook"]') as HTMLElement).getByText(/audio and video messages/)).toBeInTheDocument();
});
it.each(homepageProducts)('navigates Explore to the matched public destination for $title', product => {
  render(<MemoryRouter><HomepageProductCards /><Location /></MemoryRouter>);
  fireEvent.click(screen.getByRole('link', { name: 'Explore ' + product.title }));
  expect(screen.getByTestId('destination')).toHaveTextContent(product.href);
});
it.each(['en','it','ar','zh','vi','hi','tr','de','es','fr','nl','ja','el'])('renders new and reused card copy in %s without English fallback', async language => {
  const instance = createInstance();
  await instance.init({ lng: language, resources: { [language]: { common: JSON.parse(fs.readFileSync('src/i18n/locales/' + language + '/common.json','utf8')), landing: JSON.parse(fs.readFileSync('src/i18n/locales/' + language + '/landing.json','utf8')) } }, ns: ['common','landing'], initImmediate: false });
  const sources = [...new Set([...publicHomepageFeatureSources, ...publicHomepageUpdateSources, ...homepageProducts.flatMap(card => [card.title, card.description])])];
  render(<I18nextProvider i18n={instance}>{sources.map((text,index) => <span key={text} data-testid={'copy-' + index}><PublicCopy text={text} /></span>)}</I18nextProvider>);
  expect(publicHomepageUpdateRows[language]).toHaveLength(publicHomepageUpdateSources.length);
  for (const [index, source] of sources.entries()) {
    const rendered = screen.getByTestId('copy-' + index).textContent;
    expect(rendered).toBeTruthy();
    const newIndex = publicHomepageUpdateSources.indexOf(source as typeof publicHomepageUpdateSources[number]);
    const photoIndex = publicHomepageFeatureSources.indexOf(source as typeof publicHomepageFeatureSources[number]);
    if (photoIndex >= 0) expect(rendered).toBe(publicHomepageFeatureRows[language][photoIndex]);
    else if (newIndex >= 0) expect(rendered).toBe(publicHomepageUpdateRows[language][newIndex]);
    else if (language !== 'en' && !(language === 'fr' && source === 'Tables')) expect(rendered, source).not.toBe(source);
  }
});

it('renders each supplied photograph exactly once with responsive sources and meaningful alt text', () => {
  const { container } = render(<MemoryRouter><HomepageProductCards /></MemoryRouter>);
  const images = [...container.querySelectorAll('img')];
  expect(images).toHaveLength(24);
  expect(new Set(images.map(image => image.getAttribute('src'))).size).toBe(24);
  images.forEach((image, index) => {
    expect(image.getAttribute('src')).toMatch(new RegExp('/' + String(index + 1).padStart(2, '0') + '-.*-960.webp$'));
    expect(image.getAttribute('srcset')).toContain('480w');
    expect(image.getAttribute('srcset')).toContain('960w');
    expect(image.alt.length).toBeGreaterThan(15);
    expect(image.closest('article')?.querySelector('.ww-home-product-body h3')).toBeTruthy();
  });
});
