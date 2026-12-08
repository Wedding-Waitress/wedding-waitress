import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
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


describe('Tables reference visual boundary', () => {
  it.each(['my-events','dashboard','table-list','guest-list','qr-code','signage','invitations','place-cards','individual-table-chart','floor-plan','dietary-chart','full-seating-chart','live-slideshow','dj-mc-questionnaire','running-sheet','photo-callout-cards','photo-video-gallery'])('owns only the listed dashboard tab %s', tab => {
    render(<MemoryRouter initialEntries={['/dashboard?tab='+tab]}><DashboardInterfaceStyleScope /></MemoryRouter>);
    expect(document.body).toHaveAttribute('data-ww-tables-reference', tab);
  });
  it.each(['/gallery/fictional','/s/fictional','/qr/fictional','/rsvp/fictional','/shared-running-sheet/event/token','/djmc/token','/account/account-info','/admin/overview','/dashboard?tab=vendor-team','/dashboard?tab=planner','/dashboard?tab=wishing-well','/dashboard?tab=live-streaming'])('excludes guest, shared and unlisted destinations %s', route => {
    render(<MemoryRouter initialEntries={[route]}><DashboardInterfaceStyleScope /></MemoryRouter>);
    expect(document.body).not.toHaveAttribute('data-ww-tables-reference');
  });
  it('includes media organiser subpages and cleans up when leaving', () => {
    const Jump=()=>{const navigate=useNavigate();return <button onClick={()=>navigate('/dashboard?tab=vendor-team')}>Leave listed tab</button>;};
    const view=render(<MemoryRouter initialEntries={['/dashboard/photo-video-gallery/gallery-view']}><DashboardInterfaceStyleScope /><Jump /></MemoryRouter>);
    expect(document.body).toHaveAttribute('data-ww-tables-reference','photo-video-gallery');
    fireEvent.click(view.getByRole('button',{name:'Leave listed tab'}));
    expect(document.body).not.toHaveAttribute('data-ww-tables-reference');
    view.unmount();expect(document.body).not.toHaveAttribute('data-ww-tables-reference');
  });
});

it('applies the approved reference to the separate Guided Setup route only', () => {
  render(<MemoryRouter initialEntries={['/onboarding/event-setup?mode=additional&new=1']}><DashboardInterfaceStyleScope /></MemoryRouter>);
  expect(document.body).toHaveAttribute('data-ww-tables-reference','guided-setup');
});
