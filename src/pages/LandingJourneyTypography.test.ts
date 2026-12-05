import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readEnglishPublicSource } from '@/test/readEnglishPublicSource';

it('replaces the homepage journey with the approved introduction before the product ecosystem', () => {
  const landing = readEnglishPublicSource('src/pages/Landing.tsx');
  const introduction = readEnglishPublicSource('src/components/Layout/HomepageWendyIntroduction.tsx');
  expect(introduction).toContain("Created by wedding professionals with over 30 years of experience.");
  expect(introduction).toContain("Wedding Waitress brings wedding and event planning into one place, saving time, reducing stress and saving you lots of money on separate tools.");
  expect(introduction).toContain("This is your all in one wedding assistant.");
  expect(landing).not.toContain('From first event detail to final song');
  expect(landing).not.toContain('See the complete flow');
  expect(landing).not.toContain('ww-home-journey');
  expect(landing.indexOf('<PublicCinematicHero')).toBeLessThan(landing.indexOf('<HomepageWendyIntroduction'));
  expect(landing.indexOf('<HomepageWendyIntroduction')).toBeLessThan(landing.indexOf('homepage-products-title'));
  expect(readFileSync('src/components/Layout/Header.tsx', 'utf8')).toContain('/how-it-works');
});
