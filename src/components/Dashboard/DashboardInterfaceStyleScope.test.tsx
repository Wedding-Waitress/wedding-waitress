import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DashboardInterfaceStyleScope } from './DashboardInterfaceStyleScope';

afterEach(cleanup);
describe('dashboard interface route boundary', () => {
  it.each(['/dashboard?tab=guest-list', '/account/account-info', '/admin/overview', '/dj-mc/event/token', '/djmc/token', '/shared-running-sheet/event/token', '/running-sheet/token'])(
    'includes the authenticated interface at %s', route => {
      render(<MemoryRouter initialEntries={[route]}><DashboardInterfaceStyleScope /></MemoryRouter>);
      expect(document.body).toHaveAttribute('data-ww-dashboard-ui', 'true');
    },
  );
  it.each(['/', '/guest/123', '/account-recovery', '/gallery/123', '/running-sheet', '/dj-mc', '/shared-photo-callout-cards/token'])(
    'leaves the public or shared destination %s unchanged', route => {
      render(<MemoryRouter initialEntries={[route]}><DashboardInterfaceStyleScope /></MemoryRouter>);
      expect(document.body).not.toHaveAttribute('data-ww-dashboard-ui');
    },
  );
  it('removes the visual scope when the authenticated interface unmounts', () => {
    const view = render(<MemoryRouter initialEntries={['/dashboard']}><DashboardInterfaceStyleScope /></MemoryRouter>);
    view.unmount();
    expect(document.body).not.toHaveAttribute('data-ww-dashboard-ui');
  });
});

describe('Stage 2 strict route isolation', () => {
 it.each(['/dashboard','/account/plan-billing','/admin/promotions'])('enables Stage 2 only for owned interface %s', route => {
  const view=render(<MemoryRouter initialEntries={[route]}><DashboardInterfaceStyleScope /></MemoryRouter>);
  expect(document.body).toHaveAttribute('data-ww-dashboard-stage-two');
  view.unmount();expect(document.body).not.toHaveAttribute('data-ww-dashboard-stage-two');
 });
 it.each(['/','/qr/event','/gallery/event','/rsvp/event','/djmc/token','/shared-running-sheet/event/token','/running-sheet/token'])('does not restyle public or guest/shared route %s',route=>{
  render(<MemoryRouter initialEntries={[route]}><DashboardInterfaceStyleScope /></MemoryRouter>);
  expect(document.body).not.toHaveAttribute('data-ww-dashboard-stage-two');
 });
});
