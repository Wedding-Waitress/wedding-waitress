import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { HowItWorksStagePhoto } from './HowItWorksStagePhoto';
import { publicHowStageImageRows, publicHowStageImageSources } from '@/i18n/publicHowStageImageCopy';

afterEach(cleanup);
it.each(['en','it','ar','zh','vi','hi','tr','de','es','fr','nl','ja','el'])('provides meaningful stage photo alternatives in %s', async language => {
  const instance = createInstance();
  await instance.init({ lng: language, resources: {}, initImmediate: false });
  const { container } = render(<I18nextProvider i18n={instance}>{Array.from({ length: 6 }, (_, index) => <HowItWorksStagePhoto key={index} index={index} />)}</I18nextProvider>);
  const images = screen.getAllByRole('img');
  expect(images.map(image => image.getAttribute('alt'))).toEqual(publicHowStageImageRows[language]);
  expect(new Set(images.map(image => image.getAttribute('src'))).size).toBe(6);
  const names = ['stage-1-my-events','stage-2-event-budget','stage-3-tables','stage-4-guest-list-rsvp','stage-5-design-prepare','stage-6-share-run-day'];
  images.forEach((image, index) => {
    expect(image.getAttribute('src')).toBe('/images/how-it-works-stages/' + names[index] + '.png');
    if (language !== 'en') expect(image.getAttribute('alt')).not.toBe(publicHowStageImageSources[index]);
  });
  expect(container.querySelectorAll('picture source')).toHaveLength(6);
  container.querySelectorAll('source').forEach(source => {
    expect(source.getAttribute('srcset')).toContain('480w');
    expect(source.getAttribute('srcset')).toContain('960w');
  });
});
