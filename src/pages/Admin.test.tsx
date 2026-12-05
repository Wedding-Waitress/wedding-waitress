import React from 'react';
import { act } from '@testing-library/react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Admin } from './Admin';

const mocks=vi.hoisted(()=>({session:{user:{id:'admin-1'},access_token:'token-one'} as {user:{id:string};access_token:string}|null,adminLoading:false,adminError:null as string|null,isAdmin:true,getSession:vi.fn(),signOut:vi.fn(),rpc:vi.fn()}));
vi.mock('@/components/Admin/AdminCustomerAccountPreview',()=>({AdminCustomerAccountPreview:()=>null}));
vi.mock('@/hooks/useIsAdmin',()=>({useIsAdmin:()=>{const [,update]=React.useState(0);React.useEffect(()=>{const listener=()=>update(n=>n+1);window.addEventListener('fixture-auth',listener);return()=>window.removeEventListener('fixture-auth',listener);},[]);return {isAdmin:mocks.isAdmin,loading:mocks.adminLoading,error:mocks.adminError,retry:()=>{mocks.adminError=null;mocks.isAdmin=true;window.dispatchEvent(new Event('fixture-auth'));}};}}));
vi.mock('@/hooks/useDashboardSession',()=>({useDashboardSession:()=>{const [,update]=React.useState(0);React.useEffect(()=>{const listener=()=>update(n=>n+1);window.addEventListener('fixture-auth',listener);return()=>window.removeEventListener('fixture-auth',listener);},[]);return {session:mocks.session,loading:false,error:null,retry:vi.fn()};}}));
vi.mock('@/hooks/useProfile',()=>({useProfile:()=>({profile:{first_name:'Nader',last_name:'Elalfy',email:'admin@example.com'}})}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{rpc:mocks.rpc,auth:{getSession:mocks.getSession,signOut:mocks.signOut}}}));
vi.mock('@/components/SEO/SeoHead',()=>({SeoHead:()=>null}));
vi.mock('@/components/Account/ProfileAvatar',()=>({ProfileAvatar:()=> <span>NE</span>}));
vi.mock('@/components/Admin/AdminCentrePages',()=>({AdminOverviewPage:()=> <div>Overview page</div>,AdminCustomersPage:()=> <div>Customers page</div>,AdminSubscriptionsPaymentsPage:()=> <div>Subscriptions page</div>,AdminPromotionsPage:()=> <div>Promotions page<input aria-label="Draft promo" /></div>,AdminEventsPage:()=> <div>Events page</div>,AdminAccountLifecyclePage:()=> <div>Lifecycle page</div>}));
vi.mock('@/components/Admin/AdminOperationsPages',()=>({AdminSupportPage:()=> <div>Support page<input aria-label="Draft support" /></div>,AdminMessagesCreditsPage:()=> <div>Messages page</div>,AdminSystemHealthPage:()=> <div>Health page</div>,AdminActivityPage:()=> <div>Activity page</div>}));

const renderAdmin=(entry:string)=>{const router=createMemoryRouter([{path:'/admin/:section?',element:<Admin/>},{path:'/dashboard',element:<div>Wedding Waitress dashboard</div>},{path:'/',element:<div>Signed out</div>}],{initialEntries:[entry]});render(<RouterProvider router={router}/>);return router;};
  beforeEach(()=>{vi.clearAllMocks();mocks.session={user:{id:'admin-1'},access_token:'token-one'};mocks.adminLoading=false;mocks.adminError=null;mocks.isAdmin=true;mocks.rpc.mockResolvedValue({data:true,error:null});mocks.getSession.mockResolvedValue({data:{session:{user:{id:'admin-1'}}}});sessionStorage.setItem('ww_admin_grant',btoa(JSON.stringify({user_id:'admin-1',exp:Date.now()+600000})));sessionStorage.setItem('ww_admin_grant_sig','signed');});
describe('Admin Centre routing and protection',()=>{
  it('redirects the former Admin Events route to consolidated customer event details',async()=>{
    const router=renderAdmin('/admin/events');
    expect(await screen.findByText('Customers page')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/customers');
    expect(router.state.location.hash).toBe('#customer-events');
    expect(screen.queryByRole('link',{name:'Events'})).not.toBeInTheDocument();
  });

  it('redirects /admin to the routed overview',async()=>{const router=renderAdmin('/admin');expect(await screen.findByText('Overview page')).toBeInTheDocument();expect(router.state.location.pathname).toBe('/admin/overview');});
  it('consolidates Admin Events into Customers and preserves the other approved destinations',async()=>{renderAdmin('/admin/customers');expect(await screen.findByText('Customers page')).toBeInTheDocument();expect(screen.getAllByRole('link').filter(link=>link.getAttribute('href')?.startsWith('/admin/'))).toHaveLength(9);for(const added of ['Support','Messages & Credits','System Health','Admin Activity'])expect(screen.getByRole('link',{name:added})).toBeInTheDocument();for(const removed of ['Events','Invitations','Venues','Settings','Notifications','Logs','Feature Flags','Maintenance Mode'])expect(screen.queryByRole('link',{name:removed})).not.toBeInTheDocument();});
  it.each([['promotions-codes','Promotions page'],['support','Support page'],['messages-credits','Messages page'],['system-health','Health page'],['admin-activity','Activity page']])('opens approved %s route under the same owner gate',async(section,title)=>{renderAdmin('/admin/'+section);expect(await screen.findByText(title)).toBeInTheDocument();});
  it.each([['/admin/users','/admin/customers'],['/admin/subscriptions','/admin/subscriptions-payments'],['/admin/closed-accounts','/admin/account-lifecycle'],['/admin/logs','/admin/overview'],['/admin?tab=venues','/admin/customers']])('redirects legacy %s to %s',async(from,to)=>{const router=renderAdmin(from);await waitFor(()=>expect(router.state.location.pathname).toBe(to));});
  it('places Promotions & Codes directly between subscriptions and account lifecycle with the shared page header',async()=>{
    renderAdmin('/admin/promotions-codes');
    expect(await screen.findByText('Promotions page')).toBeInTheDocument();
    expect(screen.getByRole('heading',{level:1,name:'Promotions & Codes'})).toBeInTheDocument();
    expect(screen.getByText('Create and manage promotional campaigns and discount codes')).toBeInTheDocument();
    const links=screen.getAllByRole('link').filter(link=>link.getAttribute('href')?.startsWith('/admin/'));
    const index=links.findIndex(link=>link.getAttribute('href')==='/admin/promotions-codes');
    expect(links[index-1]).toHaveAttribute('href','/admin/subscriptions-payments');
    expect(links[index+1]).toHaveAttribute('href','/admin/account-lifecycle');
    expect(links[index]).toHaveAttribute('aria-current','page');
  });
  it('keeps the new promotions destination behind the existing admin grant',async()=>{
    sessionStorage.clear();renderAdmin('/admin/promotions-codes');
    expect(await screen.findByText('Wedding Waitress dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Promotions page')).not.toBeInTheDocument();
  });
  it('denies an ordinary user even with a forged browser grant',async()=>{mocks.isAdmin=false;renderAdmin('/admin/overview');expect(await screen.findByText('Wedding Waitress dashboard')).toBeInTheDocument();});
  it('requires the SMS verification grant before opening a route',async()=>{sessionStorage.clear();renderAdmin('/admin/events');expect(await screen.findByText('Wedding Waitress dashboard')).toBeInTheDocument();});
  it('rejects a locally valid grant without a current server proof',async()=>{mocks.rpc.mockResolvedValue({data:null,error:{code:'42501'}});renderAdmin('/admin/overview');expect(await screen.findByText('Wedding Waitress dashboard')).toBeInTheDocument();expect(screen.queryByText('Overview page')).not.toBeInTheDocument();expect(sessionStorage.getItem('ww_admin_grant')).toBeNull();});
  it('closes the admin route when a report detects expired verification',async()=>{renderAdmin('/admin/overview');await screen.findByText('Overview page');window.dispatchEvent(new Event('ww-admin-verification-expired'));expect(await screen.findByText('Wedding Waitress dashboard')).toBeInTheDocument();});
  it('keeps Back and Log Out separate',async()=>{renderAdmin('/admin/overview');await screen.findByText('Overview page');fireEvent.click(screen.getByRole('button',{name:'Log Out'}));await waitFor(()=>expect(mocks.signOut).toHaveBeenCalled());expect(await screen.findByText('Signed out')).toBeInTheDocument();});
  it('keeps the Admin Centre shell mounted while section content changes',async()=>{renderAdmin('/admin/overview');await screen.findByText('Overview page');const shell=document.querySelector('[data-admin-shell]');fireEvent.click(screen.getByRole('link',{name:'Customers'}));expect(screen.getByRole('link',{name:'Customers'})).toHaveAttribute('aria-current','page');expect(await screen.findByText('Customers page')).toBeInTheDocument();expect(document.querySelector('[data-admin-shell]')).toBe(shell);});
});

it.each([['promotions-codes','Promotions page','Draft promo'],['support','Support page','Draft support']])('retains mounted input on %s during token refresh, temporary failure and retry',async(section,title,label)=>{
 const router=renderAdmin('/admin/'+section);await screen.findByText(title);
 const input=screen.getByLabelText(label);fireEvent.change(input,{target:{value:'Wedding & Bride Expo 2027'}});
 let finish!:(value:unknown)=>void;mocks.rpc.mockReturnValueOnce(new Promise(resolve=>finish=resolve));
 act(()=>{mocks.session={...mocks.session!,access_token:'token-two'};mocks.adminLoading=true;window.dispatchEvent(new Event('fixture-auth'));});
 expect(screen.getByLabelText(label)).toBe(input);expect(input).toHaveValue('Wedding & Bride Expo 2027');expect(router.state.location.pathname).toBe('/admin/'+section);
 await act(async()=>{finish({data:null,error:{code:'NETWORK_ERROR'}});mocks.adminLoading=false;window.dispatchEvent(new Event('fixture-auth'));});
 expect(await screen.findByRole('alert')).toHaveTextContent('temporarily unavailable');expect(sessionStorage.getItem('ww_admin_grant')).not.toBeNull();expect(input).toHaveValue('Wedding & Bride Expo 2027');
 fireEvent.click(screen.getByRole('button',{name:'Try administrator verification again'}));await waitFor(()=>expect(screen.queryByRole('alert')).not.toBeInTheDocument());
 expect(screen.getByLabelText(label)).toBe(input);expect(router.state.location.pathname).toBe('/admin/'+section);
});
it('retains input after a recoverable role-check failure, then denies a confirmed role revocation',async()=>{
 const router=renderAdmin('/admin/promotions-codes');await screen.findByText('Promotions page');const input=screen.getByLabelText('Draft promo');fireEvent.change(input,{target:{value:'W&BEXPO27'}});
 act(()=>{mocks.isAdmin=false;mocks.adminError='Unable to verify administrator access.';window.dispatchEvent(new Event('fixture-auth'));});
 expect(await screen.findByRole('alert')).toHaveTextContent('Unable to verify');expect(input).toHaveValue('W&BEXPO27');expect(router.state.location.pathname).toBe('/admin/promotions-codes');
 act(()=>{mocks.adminError=null;window.dispatchEvent(new Event('fixture-auth'));});expect(await screen.findByText('Wedding Waitress dashboard')).toBeInTheDocument();
});
it('does not open admin for a signed-out session',async()=>{
 mocks.session=null;renderAdmin('/admin/promotions-codes');expect(await screen.findByText('Wedding Waitress dashboard')).toBeInTheDocument();expect(screen.queryByLabelText('Draft promo')).not.toBeInTheDocument();
});
