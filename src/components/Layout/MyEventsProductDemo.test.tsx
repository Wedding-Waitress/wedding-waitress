import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { MyEventsProductDemo } from './MyEventsProductDemo';
import { publicMyEventsPreviewRows } from '@/i18n/publicMyEventsPreviewCopy';

afterEach(cleanup);
it.each(Object.keys(publicMyEventsPreviewRows))('labels the fictional preview in %s without adding interactive controls', async language => {
  const instance = createInstance();
  await instance.init({ lng: language, resources: {}, initImmediate: false });
  const description = 'Existing product description';
  const { container } = render(<I18nextProvider i18n={instance}><MyEventsProductDemo description={description} /></I18nextProvider>);
  const labels = publicMyEventsPreviewRows[language];
  expect(screen.getByRole('figure', { name: labels[0] })).toBeInTheDocument();
  expect(screen.getByText(labels[1])).toBeInTheDocument();
  expect(screen.getByText(labels[5])).toBeInTheDocument();
  expect(screen.getByText('Alex & Jamie')).toBeInTheDocument();
  expect(screen.getByText('Willowglass Gardens')).toBeInTheDocument();
  expect(screen.getByText(description)).toBeInTheDocument();
  const date = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date('2027-09-18T12:00:00Z'));
  expect(screen.getByText(date, { exact: false })).toBeInTheDocument();
  expect(container.querySelectorAll('a,button,input')).toHaveLength(0);
});
