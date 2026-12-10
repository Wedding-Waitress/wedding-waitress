import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminAccountLifecyclePage, AdminCustomersPage, AdminEventsPage, AdminOverviewPage, AdminSubscriptionsPaymentsPage, AdminPromotionsPage } from './AdminCentrePages';
import { clearAllCaches } from '@/lib/cacheRegistry';

const mocks=vi.hoisted(()=>({rpc:vi.fn(),invoke:vi.fn()}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{rpc:mocks.rpc,functions:{invoke:mocks.invoke}}}));
const snapshot={reporting_version:2,generated_at:'2026-08-19T00:00:00Z',platform_totals:{customers:3,events:2,tables:12,guests:80,seated_guests:70,invitations_sent:25,media_items:14,media_storage_bytes:2048,guestbook_entries:6,photo_booth_captures:4,feature_configurations:9},customers:[{id:'host-1',full_name:'Alex Host',email:'alex@example.com',mobile:null,signup_date:'2026-08-18',email_confirmed_at:'2026-08-18',last_sign_in_at:'2026-08-19',customer_type:'host',account_status:'active',plan_name:'Premium',plan_status:'active',plan_started_at:'2026-08-18',plan_expires_at:'2027-08-18',event_count:2,guest_count:80,table_count:12,seated_guest_count:70,feature_usage_count:9,media_item_count:14,team_member_count:3,active_team_member_count:2},{id:'vendor-1',full_name:'Venue Co',email:'venue@example.com',mobile:null,signup_date:'2026-08-01',email_confirmed_at:null,last_sign_in_at:null,customer_type:'vendor',account_status:'suspended',plan_name:'Vendor Pro',plan_status:'pending_approval',plan_started_at:'2026-08-01',plan_expires_at:'2026-09-01',event_count:0}],subscriptions:[{id:'sub-1',user_id:'host-1',customer_name:'Alex Host',email:'alex@example.com',plan_name:'Starter Trial',price_aud:0,subscription_status:'trialing',payment_status:'recorded',started_at:'2026-08-18',expires_at:'2026-08-22',created_at:'2026-08-18',is_read_only:false,vendor_approval_status:'not_applicable'},{id:'sub-2',user_id:'vendor-1',customer_name:'Venue Co',email:'venue@example.com',plan_name:'Vendor Pro',price_aud:100,subscription_status:'pending_approval',payment_status:'recorded',started_at:'2026-08-01',expires_at:'2026-09-01',created_at:'2026-08-01',is_read_only:true,vendor_approval_status:'pending'}],events:[{id:'event-1',user_id:'host-1',name:'Alex Wedding',event_type:'wedding',effective_date:'2026-09-20',venue:'Harbour Room',created_at:'2026-08-10',owner_name:'Alex Host',owner_email:'alex@example.com',guest_count:80,seated_guest_count:70,unseated_guest_count:10,dietary_guest_count:8,table_count:12,seating_capacity:96,invitations_sent:25,attending_count:18,feature_count:9,media_photo_count:10,media_video_count:4,guestbook_text_count:4,guestbook_recording_count:2,photo_booth_capture_count:4,qr_scan_count:22,plan_name:'Premium',event_status:'upcoming'}],lifecycle:[{account_owner_id:'closed-1',customer_name:'Closed Customer',email:'closed@example.com',status:'scheduled_for_deletion',deletion_requested_at:'2026-08-01',purge_after:'2027-08-01',reactivated_at:null,stripe_cancellation_succeeded:false,deletion_processing_error:'private diagnostic',updated_at:'2026-08-01',previous_plan:'Premium',purge_status:'scheduled'}],payments:[],recent_admin_actions:[],configuration:{account_lifecycle:true,admin_actions:true,stripe_live_data:false,platform_reporting:true}};
describe('Admin Centre operational pages',()=>{
  it('shows pending sign-ups without inventing a trial or enabling profile-dependent actions',async()=>{
    const pending={...snapshot.customers[0],id:'pending-signup',full_name:'Sign-up awaiting profile',email:'pending@example.test',plan_name:null,plan_status:null,email_confirmed_at:null,identity_state:'missing_profile',auth_record_exists:true,profile_record_exists:false,account_status:'pending_verification'};
    mocks.rpc.mockResolvedValue({data:{...snapshot,customers:[pending],lifecycle:[],signup_reconciliation:{missing_profiles:1,unmatched_profiles:0}},error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    const row=within((await screen.findByText('Sign-up awaiting profile',{selector:'strong'})).closest('tr')!);
    expect(row.getByText('Pending verification')).toBeInTheDocument();
    expect(row.getByText('No plan recorded')).toBeInTheDocument();
    expect(row.getByRole('button',{name:'Suspend'})).toBeDisabled();
    expect(row.getByRole('button',{name:'Deleted'})).toBeDisabled();
    expect(row.getByRole('button',{name:'Open account'})).toBeDisabled();
    expect(row.getByRole('button',{name:'Resend Verification'})).toBeEnabled();
    expect(screen.getByRole('note',{name:'Sign-up reporting reconciliation'})).toHaveTextContent('1 sign-ups awaiting profiles');
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it('clearly marks unmatched profiles and keeps account actions unavailable',async()=>{
    const orphan={...snapshot.customers[0],id:'unmatched-profile',full_name:'Saved Profile',email_confirmed_at:null,identity_state:'missing_auth',auth_record_exists:false,profile_record_exists:true,account_status:'unmatched_profile',plan_name:null};
    mocks.rpc.mockResolvedValue({data:{...snapshot,customers:[orphan],lifecycle:[],signup_reconciliation:{missing_profiles:0,unmatched_profiles:1}},error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    const row=within((await screen.findByText('Saved Profile',{selector:'strong'})).closest('tr')!);
    expect(row.getByText('Unmatched profile')).toBeInTheDocument();
    expect(row.queryByRole('button',{name:'Resend Verification'})).not.toBeInTheDocument();
    expect(row.getByRole('button',{name:'Suspend'})).toBeDisabled();
    expect(row.getByRole('button',{name:'Open account'})).toBeDisabled();
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it('does not count unmatched profiles as registered customers',async()=>{
    mocks.rpc.mockResolvedValue({data:{...snapshot,customers:[...snapshot.customers,{...snapshot.customers[0],id:'unmatched-profile',auth_record_exists:false,identity_state:'missing_auth'}],lifecycle:[]},error:null});
    render(<MemoryRouter><AdminOverviewPage/></MemoryRouter>);
    expect((await screen.findByText('Total registered customers')).parentElement?.querySelector('strong')).toHaveTextContent('2');
  });
  it('identifies missing subscription profiles without inventing customer details and supports ID search',async()=>{
    const original=JSON.stringify(snapshot);
    mocks.rpc.mockResolvedValue({data:{...snapshot,subscriptions:[snapshot.subscriptions[0],{...snapshot.subscriptions[1],id:'missing-profile',user_id:'preserved-account-id',customer_name:' ',email:null}]},error:null});
    render(<MemoryRouter><AdminSubscriptionsPaymentsPage/></MemoryRouter>);
    const fallback=await screen.findByText('Profile unavailable');
    const row=within(fallback.closest('tr')!);
    expect(row.getByText('Account ID: preserved-account-id')).toBeInTheDocument();
    expect(row.getByRole('link',{name:'View Customer'})).toHaveAttribute('href','/admin/customers?preview=preserved-account-id');
    expect(screen.getByText('Alex Host',{selector:'td'})).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Search subscriptions'),{target:{value:'preserved-account-id'}});
    expect(screen.getByText('Profile unavailable')).toBeInTheDocument();
    expect(screen.queryByText('Alex Host',{selector:'td'})).not.toBeInTheDocument();
    expect(JSON.stringify(snapshot)).toBe(original);
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it('counts retained customer identities once and separates actual pending deletion',async()=>{
    const retained={...snapshot.lifecycle[0],admin_deleted_at:'2026-09-12',purge_after:'infinity',purge_status:'admin_retained'};
    mocks.rpc.mockResolvedValue({data:{...snapshot,customers:[...snapshot.customers,{...snapshot.customers[0],id:'closed-1'}],lifecycle:[retained,{...snapshot.lifecycle[0],account_owner_id:'pending-1'}]},error:null});
    render(<MemoryRouter><AdminOverviewPage/></MemoryRouter>);
    expect((await screen.findByText('Total registered customers')).parentElement?.querySelector('strong')).toHaveTextContent('4');
    expect(screen.getByText('Awaiting permanent deletion').parentElement?.querySelector('strong')).toHaveTextContent('1');
    expect(screen.getByText('Indefinitely retained accounts').parentElement?.querySelector('strong')).toHaveTextContent('1');
  });
  it('keeps restore available but removes delay and purge controls for indefinitely retained records',async()=>{
    mocks.rpc.mockResolvedValue({data:{...snapshot,lifecycle:[{...snapshot.lifecycle[0],admin_deleted_at:'2026-09-12',purge_after:'infinity',purge_status:'admin_retained'}]},error:null});
    render(<MemoryRouter><AdminAccountLifecyclePage/></MemoryRouter>);
    expect(await screen.findByText('Retained indefinitely')).toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Reactivate'})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Delay deletion'})).not.toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Permanently Delete Now'})).not.toBeInTheDocument();
    expect(screen.getByText('Awaiting permanent deletion').parentElement?.querySelector('strong')).toHaveTextContent('0');
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it('keeps promotions off subscriptions and mounts campaign controls with a read-only list request',async()=>{
    const view=render(<MemoryRouter><AdminSubscriptionsPaymentsPage/></MemoryRouter>);
    await screen.findAllByRole('link',{name:'View Customer'});
    expect(screen.queryByRole('heading',{name:'Promotions & Codes'})).not.toBeInTheDocument();
    view.unmount();mocks.rpc.mockClear();mocks.invoke.mockClear();
    mocks.invoke.mockResolvedValue({data:{success:true,data:[]},error:null});
    const promotions=render(<MemoryRouter><AdminPromotionsPage/></MemoryRouter>);
    expect(promotions.container.querySelector('[data-admin-page]')).toBeInTheDocument();
    expect(screen.getByRole('heading',{name:'Promotions & Codes'})).toBeInTheDocument();
    expect(screen.getByLabelText('Campaign name')).toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Create promo code'})).toBeInTheDocument();
    await waitFor(()=>expect(mocks.invoke).toHaveBeenCalled());
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.invoke.mock.calls.every(([name, options])=>name==='admin-promotions'&&options.body.action==='list')).toBe(true);
  });
  it('links each subscription to that customer’s existing read-only preview',async()=>{
    render(<MemoryRouter><AdminSubscriptionsPaymentsPage/></MemoryRouter>);
    const links=await screen.findAllByRole('link',{name:'View Customer'});
    expect(links[0]).toHaveAttribute('href','/admin/customers?preview=host-1');
    expect(links[1]).toHaveAttribute('href','/admin/customers?preview=vendor-1');
  });
  it('does not classify a restored account as retained merely because an old infinite deadline remains',async()=>{
    mocks.rpc.mockResolvedValue({data:{...snapshot,lifecycle:[{...snapshot.lifecycle[0],status:'reactivated',purge_after:'infinity',purge_status:'not_due',admin_deleted_at:null}]},error:null});
    render(<MemoryRouter><AdminAccountLifecyclePage/></MemoryRouter>);
    await screen.findByText('Reactivated accounts');
    expect(screen.getByText('Indefinitely retained accounts').parentElement?.querySelector('strong')).toHaveTextContent('0');
    expect(screen.queryByText('Retained indefinitely')).not.toBeInTheDocument();
  });
  it.each([['Customer type','host'],['Plan','Essential'],['Account status','Active'],['Email verification','verified']])('returns to the first page when %s changes',async(label,value)=>{
    const customers=Array.from({length:30},(_,i)=>({...snapshot.customers[0],id:`customer-${i}`,full_name:`Person ${i}`,customer_type:i<5?'host':'vendor',plan_name:i<5?'Essential':'Premium',account_status:i<5?'active':'suspended',email_confirmed_at:i<5?'2026-08-18':null}));
    mocks.rpc.mockResolvedValue({data:{...snapshot,customers,lifecycle:[]},error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    await screen.findByText('Person 0',{selector:'strong'});
    fireEvent.click(screen.getByRole('button',{name:'Next'}));
    expect(screen.getByText('Page 2 · 30 records')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(label),{target:{value}});
    expect(screen.getByText('Page 1 · 5 records')).toBeInTheDocument();
    expect(within(screen.getByRole('region',{name:'Customer database'})).getByText('Person 0',{selector:'strong'})).toBeInTheDocument();
  });
  it('clamps a page after a refreshed snapshot shrinks the customer list',async()=>{
    const customers=Array.from({length:30},(_,i)=>({...snapshot.customers[0],id:`customer-${i}`,full_name:`Person ${i}`}));
    mocks.rpc.mockResolvedValue({data:{...snapshot,customers,lifecycle:[]},error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    await screen.findByText('Person 0',{selector:'strong'});
    fireEvent.click(screen.getByRole('button',{name:'Next'}));
    mocks.rpc.mockResolvedValue({data:{...snapshot,customers:customers.slice(0,2),lifecycle:[]},error:null});
    fireEvent.click(screen.getByRole('button',{name:'Refresh'}));
    expect(await screen.findByText('Page 1 · 2 records')).toBeInTheDocument();
    expect(screen.queryByText('No customers match these filters.')).not.toBeInTheDocument();
  });
  it('counts legacy Unlimited subscriptions under Ultimate and removes vendor approval overview UI',async()=>{
    mocks.rpc.mockResolvedValue({data:{...snapshot,subscriptions:[...snapshot.subscriptions,{...snapshot.subscriptions[0],id:'ultimate-sub',plan_name:'Unlimited',subscription_status:'active',created_at:'2026-10-14',expires_at:'2099-01-01'}]},error:null});
    render(<MemoryRouter><AdminOverviewPage/></MemoryRouter>);
    const label=await screen.findByText('Ultimate customers');
    expect(label.parentElement).toHaveTextContent('1');
    expect(screen.getByText('Essential customers')).toBeInTheDocument();
    expect(screen.getByText('Premium customers')).toBeInTheDocument();
    expect(screen.queryByText('Unlimited customers')).not.toBeInTheDocument();
    expect(screen.queryByText('Vendor Pro customers')).not.toBeInTheDocument();
    expect(screen.queryByText(/Vendor Pro approval/)).not.toBeInTheDocument();
    expect(screen.getByText('Cancelled plans')).toBeInTheDocument();
    expect(screen.getByText('Expired subscription records')).toBeInTheDocument();
    expect(screen.getByText('Past-due or unpaid')).toBeInTheDocument();
  });
  it('keeps historical subscriptions visible without approval actions and filters Ultimate aliases together',async()=>{
    const original=JSON.stringify(snapshot);
    mocks.rpc.mockResolvedValue({data:{...snapshot,subscriptions:[...snapshot.subscriptions,{...snapshot.subscriptions[0],id:'ultimate-sub',plan_name:'Unlimited',subscription_status:'active'}]},error:null});
    render(<MemoryRouter><AdminSubscriptionsPaymentsPage/></MemoryRouter>);
    expect(await screen.findByText('Vendor Pro (discontinued historical plan)',{selector:'td'})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Approve'})).not.toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Reject'})).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Subscription plan'),{target:{value:'Ultimate'}});
    expect(screen.getByText('Ultimate',{selector:'td'})).toBeInTheDocument();
    expect(screen.queryByText('Vendor Pro (discontinued historical plan)',{selector:'td'})).not.toBeInTheDocument();
    expect(JSON.stringify(snapshot)).toBe(original);
  });
  it('keeps core customer columns and preserves six account detail groups below Events',async()=>{
    mocks.rpc.mockImplementation(async(name)=>name==='admin_get_account_access_detail'
      ? {data:{control:{status:'suspended',customer_reason:'Please reply',internal_audit_reason:'Owner review'},review:null,replies:[{id:'reply',message:'Customer response',status:'new',created_at:'2026-09-12T00:00:00Z'}]},error:null}
      : {data:snapshot,error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    const row=(await screen.findByText('Alex Host',{selector:'strong'})).closest('tr')!;
    const cells=row.querySelectorAll('td');
    expect(cells).toHaveLength(12);
    expect(within(screen.getByRole('region',{name:'Customer database'})).getAllByRole('columnheader').map(cell=>cell.textContent)).toEqual(['Customer','Customer ID','Email verification','Mobile number','Type','Sign-up / Last active','Plan','Events','Account','Actions','Account preview','Country']);
    expect(screen.queryByRole('button',{name:'View'})).not.toBeInTheDocument();
    expect(screen.getByRole('button',{name:'View Event'})).toBeInTheDocument();
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    const account=screen.getByText('Alex Host',{selector:'summary span'}).closest('details')!;account.open=true;fireEvent(account,new Event('toggle'));
    expect(within(account).getByText('18 Aug 2026 – 18 Aug 2027')).toBeInTheDocument();
    expect(within(account).getByText('12 tables · 80 guests · 70 seated')).toBeInTheDocument();
    expect(within(account).getByText('9 across this customer\u0027s events')).toBeInTheDocument();
    expect(within(account).getByText('14 uploaded items')).toBeInTheDocument();
    expect(within(account).getByText('2 active of 3 recorded seats')).toBeInTheDocument();
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    const details=account.querySelector('[aria-label="Owner access review"] details')! as HTMLDetailsElement;details.open=true;fireEvent(details,new Event('toggle'));
    expect(await screen.findByText('Customer response')).toBeInTheDocument();
    expect(mocks.rpc).toHaveBeenLastCalledWith('admin_get_account_access_detail',{p_target:'host-1'});
    expect(screen.getByText('Owner review')).toBeInTheDocument();
    expect(mocks.invoke).toHaveBeenCalledWith('admin-payment-refund', expect.objectContaining({ body: expect.objectContaining({ action: 'customer_history', customer_id: 'host-1' }) }));
    expect(mocks.invoke.mock.calls.every(([, options]) => options.body.action === 'customer_history')).toBe(true);
  });
  it('consolidates all event metrics and rows without collapsing multiple events per customer',async()=>{
    vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-08-19T04:00:00Z'));
    const second={...snapshot.events[0],id:'event-2',name:'Alex reception',guest_count:20,event_status:'active',event_type:'cocktail'};
    mocks.rpc.mockResolvedValue({data:{...snapshot,events:[...snapshot.events,second]},error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    await screen.findByText('Alex Host',{selector:'strong'});
    const panel=within(screen.getByLabelText('Customer events'));
    const summary=screen.getByLabelText('Account & event summary');
    const database=screen.getByRole('region',{name:'Customer database'});
    expect(summary.parentElement).toBe(database.parentElement);
    expect(database).not.toContainElement(summary);
    expect(summary).toHaveAttribute('data-admin-page');
    expect(database).toHaveAttribute('data-admin-page');
    expect(within(database).getByRole('heading',{name:'Customer database'})).toBeInTheDocument();
    expect(screen.getAllByRole('heading',{name:'Account & event summary'})).toHaveLength(1);
    expect(summary.compareDocumentPosition(document.querySelector('[data-admin-customers-table]')!)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for(const [label,value] of [['Total sign-ups','2'],['Total events created','2'],['Upcoming events','2'],['Past events','0'],['Total guests','100']]) {
      expect(within(summary).getByText(label).parentElement?.querySelector('strong')).toHaveTextContent(value);
    }
    expect(within(summary).queryByText('Average guests per event')).not.toBeInTheDocument();
    expect(within(summary).queryByText('Events awaiting a date')).not.toBeInTheDocument();
    expect(within(summary).getByText('Happening today or in the future')).toBeInTheDocument();
    expect(within(summary).getAllByText(/^(Total sign-ups|Total events created|Upcoming events|Past events|Total guests)$/).map(node=>node.textContent)).toEqual(['Total sign-ups','Total events created','Upcoming events','Past events','Total guests']);
    vi.useRealTimers();
    expect(panel.getAllByRole('columnheader').map(cell=>cell.textContent)).toEqual(['Event','Owner','Date / venue','Guests','RSVP','Plan','Status','Created','Actions']);
    expect(panel.getByText('Alex Wedding')).toBeInTheDocument();
    expect(panel.getByText('Alex reception')).toBeInTheDocument();
    expect(panel.getAllByRole('button',{name:'View Event'})).toHaveLength(2);
    expect(panel.getAllByText('Alex Host',{selector:'summary span'})).toHaveLength(1);
    expect(panel.getByText('Venue Co',{selector:'summary span'}).closest('summary')).toHaveTextContent('0 events');
    fireEvent.change(panel.getByLabelText('Event type'),{target:{value:'cocktail'}});
    expect(panel.queryByText('Alex Wedding')).not.toBeInTheDocument();
    expect(panel.getByText('Alex reception')).toBeInTheDocument();
    expect(screen.getByText('Page 1 · 3 records')).toBeInTheDocument();
    fireEvent.click(panel.getByRole('button',{name:'View Event'}));
    expect(screen.getByRole('heading',{name:'Alex reception'})).toBeInTheDocument();
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it('shows the existing customer-facing ID consistently in the consolidated table after refresh',async()=>{
    const customers=snapshot.customers.map(c=>({...c,account_id:c.id==='host-1'?'AU-EXIST123':null}));
    mocks.rpc.mockResolvedValue({data:{...snapshot,customers,admin_logical_deletion_ready:true},error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    const row=(await screen.findByText('Alex Host',{selector:'strong'})).closest('tr')!;
    expect(row.querySelectorAll('td')[1]).toHaveTextContent('AU-EXIST123');
    expect(screen.queryByRole('button',{name:'View'})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Refresh'}));
    await waitFor(()=>expect(mocks.rpc.mock.calls.filter(call=>call[0]==='get_admin_platform_snapshot')).toHaveLength(2));
    expect(screen.getByText('Alex Host',{selector:'strong'}).closest('tr')!.querySelectorAll('td')[1]).toHaveTextContent('AU-EXIST123');
  });
  it('preserves supplied mobile and shows only two recorded-date rows',async()=>{
    const customers=snapshot.customers.map(c=>({...c,mobile:c.id==='host-1'?'0411 123 456':null}));
    mocks.rpc.mockResolvedValue({data:{...snapshot,customers,admin_logical_deletion_ready:true},error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    const row=(await screen.findByText('Alex Host',{selector:'strong'})).closest('tr')!;
    const cells=row.querySelectorAll('td');
    expect(cells[3]).toHaveTextContent('0411 123 456');
    expect(cells[3]).not.toHaveTextContent('calling code');
    expect(cells[5].children).toHaveLength(2);
    expect(cells[5]).toHaveTextContent('Signed up');
    expect(cells[5]).toHaveTextContent('Last active');
    expect(cells[5]).not.toHaveTextContent('Last sign-in');
  });
  it('refreshes committed blocked status while reporting incomplete session revocation',async()=>{
    mocks.invoke.mockResolvedValueOnce({data:{success:false,state_changed:true,error:'Access is blocked, but session revocation could not be confirmed.'},error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    await screen.findByText('Alex Host',{selector:'strong'});
    fireEvent.click(screen.getByRole('button',{name:'Suspend'}));
    fireEvent.change(screen.getByPlaceholderText('Required for the secure audit record'),{target:{value:'Owner access review'}});
    fireEvent.change(screen.getByPlaceholderText('Explain why access is suspended and how the customer can respond'),{target:{value:'Please reply for review.'}});
    fireEvent.click(screen.getByRole('button',{name:'Confirm action'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('session revocation could not be confirmed');
    await waitFor(()=>expect(mocks.rpc).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('button',{name:'Confirm action'})).toBeEnabled();
  });
  it('does not offer indefinite deletion against an older backend',async()=>{
    mocks.rpc.mockResolvedValue({data:snapshot,error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    await screen.findByText('Alex Host',{selector:'strong'});
    screen.getAllByRole('button',{name:'Deleted'}).forEach(button=>expect(button).toBeDisabled());
  });
  it('keeps retained closed accounts visible with exactly the three approved display states',async()=>{
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    await screen.findByText('Closed Customer',{selector:'strong'});
    expect(screen.getByText('No plan recorded')).toBeInTheDocument();
    const customerCells=screen.getByText('Alex Host',{selector:'strong'}).closest('tr')!.querySelectorAll('td');
    expect(customerCells[0]).not.toHaveTextContent('alex@example.com');
    expect(customerCells[1]).toHaveTextContent('Not available');
    expect(customerCells[2]).toHaveTextContent('alex@example.com');
    expect(screen.queryByRole('button',{name:'Force Sign-Out'})).not.toBeInTheDocument();
    const accountBadges=[...document.querySelectorAll('[data-account-status]')];
    accountBadges.forEach(badge=>expect(badge.getAttribute('data-access-colour')).toBe(badge.textContent?.trim()==='Active'?'green':'red'));
    expect(accountBadges.map(badge=>badge.textContent?.trim()).sort()).toEqual(['Active','Deleted','Suspended']);
    accountBadges.forEach(badge=>expect(badge.className).toContain('accountStatusBadge'));
    expect(screen.getAllByText('Active').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Suspended').length).toBeGreaterThan(0);
    const status=screen.getByLabelText('Account status');
    expect([...status.querySelectorAll('option')].map(option=>option.textContent)).toEqual(['All access states','Active','Suspended','Deleted']);
    fireEvent.change(status,{target:{value:'Deleted'}});
    expect(screen.getByText('Closed Customer',{selector:'strong'})).toBeInTheDocument();
    expect(screen.queryByText('Alex Host',{selector:'strong'})).not.toBeInTheDocument();
    expect(screen.getByText('Closed Customer',{selector:'strong'}).closest('tr')!.querySelectorAll('td')[8]).toHaveTextContent('Deleted');
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it('labels deletion honestly without changing the existing delayed closure action',async()=>{
    mocks.rpc.mockResolvedValue({data:{...snapshot,admin_logical_deletion_ready:true},error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    await screen.findByText('Alex Host',{selector:'strong'});
    fireEvent.click(screen.getAllByRole('button',{name:'Deleted'})[0]);
    expect(screen.getByRole('heading',{name:'Delete Account'})).toBeInTheDocument();
    expect(screen.getByText(/retains account information/)).toHaveTextContent('indefinitely for administration');
    expect(screen.getByText(/retains account information/)).toHaveTextContent('customer cannot reactivate');
    expect(mocks.invoke).not.toHaveBeenCalled();
    fireEvent.change(screen.getByPlaceholderText('Required for the secure audit record'),{target:{value:'Approved delayed account deletion'}});
    fireEvent.click(screen.getByRole('button',{name:'Confirm action'}));
    await waitFor(()=>expect(mocks.invoke).toHaveBeenCalledWith('admin-account-action',expect.objectContaining({body:expect.objectContaining({action:'close_account',target_id:'host-1'})})));
  });
  it('recovers a rejected action request without claiming success or leaving confirmation stuck',async()=>{
    mocks.invoke.mockRejectedValueOnce(new Error('private transport detail'));
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    await screen.findByText('Alex Host',{selector:'strong'});
    fireEvent.click(screen.getByRole('button',{name:'Suspend'}));
    fireEvent.change(screen.getByPlaceholderText('Required for the secure audit record'),{target:{value:'Operational review'}});
    fireEvent.change(screen.getByPlaceholderText('Explain why access is suspended and how the customer can respond'),{target:{value:'Please contact our team for review.'}});
    fireEvent.click(screen.getByRole('button',{name:'Confirm action'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('Check the record before retrying.');
    expect(screen.getByRole('button',{name:'Confirm action'})).toBeEnabled();
    expect(screen.queryByText('private transport detail')).not.toBeInTheDocument();
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
  });
  it('falls back once for a PostgREST missing RPC without bypassing authorization',async()=>{
    clearAllCaches();
    mocks.rpc.mockReset();
    mocks.rpc.mockResolvedValueOnce({data:null,error:{code:'PGRST202',message:'RPC missing from schema cache'}}).mockResolvedValueOnce({data:snapshot,error:null});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    expect(await screen.findByText('Alex Host',{selector:'strong'})).toBeInTheDocument();
    expect(mocks.rpc.mock.calls.map(call=>call[0])).toEqual(['get_admin_platform_snapshot','get_admin_centre_snapshot']);
  });
  it('never falls back after a permission denial',async()=>{
    mocks.rpc.mockResolvedValue({data:null,error:{code:'42501',message:'Admin access required'}});
    render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
    expect(await screen.findByText('Admin data is temporarily unavailable')).toBeInTheDocument();
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
  });
  beforeEach(()=>{clearAllCaches();mocks.rpc.mockReset();mocks.invoke.mockReset();mocks.rpc.mockResolvedValue({data:{...snapshot,admin_logical_deletion_ready:true},error:null});mocks.invoke.mockResolvedValue({data:{success:true},error:null});});
  it('keeps free trials separate from active paid customers',async()=>{render(<MemoryRouter><AdminOverviewPage/></MemoryRouter>);expect(await screen.findByText('Active free trials')).toBeInTheDocument();expect(screen.getByText('Active paid customers')).toBeInTheDocument();});
  it('filters Vendors & Venues without duplicating closed accounts',async()=>{render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);await screen.findByText('Alex Host',{selector:'strong'});fireEvent.change(screen.getByLabelText('Customer type'),{target:{value:'vendor'}});const database=within(screen.getByRole('region',{name:'Customer database'}));expect(database.getByText('Venue Co')).toBeInTheDocument();expect(database.queryByText('Alex Host',{selector:'strong'})).not.toBeInTheDocument();expect(database.queryByText('Closed Customer')).not.toBeInTheDocument();});
  it('renders actual subscription/payment states and filters event search',async()=>{const {unmount}=render(<MemoryRouter><AdminSubscriptionsPaymentsPage/></MemoryRouter>);expect(await screen.findByText('pending approval')).toBeInTheDocument();unmount();render(<MemoryRouter><AdminEventsPage/></MemoryRouter>);await screen.findByText('Alex Wedding');fireEvent.change(screen.getByLabelText('Search events'),{target:{value:'not present'}});expect(screen.getByText('No events match these filters.')).toBeInTheDocument();});
  it('shows a branded friendly lifecycle unavailable state without printing the raw database error',async()=>{mocks.rpc.mockResolvedValue({data:null,error:{code:'42883',message:'function get_account_closure_admin_summary does not exist'}});render(<MemoryRouter><AdminAccountLifecyclePage/></MemoryRouter>);expect(await screen.findByText('Admin data is temporarily unavailable')).toBeInTheDocument();expect(screen.queryByText(/get_account_closure_admin_summary/)).not.toBeInTheDocument();});
  it('requires separate customer-visible and internal reasons before suspension',async()=>{render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);await screen.findByText('Alex Host',{selector:'strong'});fireEvent.click(screen.getByRole('button',{name:'Suspend'}));const confirm=screen.getByRole('button',{name:'Confirm action'});expect(confirm).toBeDisabled();fireEvent.change(screen.getByPlaceholderText('Required for the secure audit record'),{target:{value:'Fraud review requested'}});expect(confirm).toBeDisabled();fireEvent.change(screen.getByPlaceholderText('Explain why access is suspended and how the customer can respond'),{target:{value:'Please reply so we can review your access.'}});expect(confirm).toBeEnabled();fireEvent.click(confirm);await waitFor(()=>expect(mocks.invoke).toHaveBeenCalledWith('admin-account-action',expect.objectContaining({body:expect.objectContaining({action:'suspend',reason:'Fraud review requested',customer_reason:'Please reply so we can review your access.'})})));});
  it('reuses the protected in-memory snapshot across Admin page navigation',async()=>{const first=render(<MemoryRouter><AdminOverviewPage/></MemoryRouter>);await screen.findByText('Active free trials');first.unmount();render(<MemoryRouter><AdminEventsPage/></MemoryRouter>);expect(await screen.findByText('Alex Wedding')).toBeInTheDocument();expect(mocks.rpc).toHaveBeenCalledTimes(1);});
  it('shows authoritative feature totals and refreshes without reloading or another OTP',async()=>{render(<MemoryRouter><AdminOverviewPage/></MemoryRouter>);expect(await screen.findByText('Platform feature usage')).toBeInTheDocument();expect(screen.getByText('Photo-booth captures')).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Refresh'}));await waitFor(()=>expect(mocks.rpc).toHaveBeenCalledTimes(2));expect(mocks.rpc).toHaveBeenLastCalledWith('get_admin_platform_snapshot');});
  it('shows privacy-minimised event feature detail from the correct event aggregate',async()=>{render(<MemoryRouter><AdminEventsPage/></MemoryRouter>);await screen.findByText('Alex Wedding');fireEvent.click(screen.getByRole('button',{name:'View Event'}));expect(screen.getByText(/12 tables · 96 capacity · 70 seated · 10 unseated/)).toBeInTheDocument();expect(screen.getByText(/10 photos · 4 videos · 4 photo-booth captures · 6 guestbook entries/)).toBeInTheDocument();});
});



it('refreshes confirmed admin plan totals on focus and normalises legacy Ultimate records',async()=>{
 clearAllCaches();mocks.rpc.mockReset();const customer={...snapshot.customers[0],plan_name:'Essential'};const sub={...snapshot.subscriptions[0],user_id:customer.id,plan_name:'Essential',subscription_status:'active',expires_at:'2099-01-01',created_at:'2026-11-01'};
 mocks.rpc.mockResolvedValue({data:{...snapshot,customers:[customer],subscriptions:[sub]},error:null});render(<MemoryRouter><AdminOverviewPage/></MemoryRouter>);await waitFor(()=>expect(screen.getByText('Essential customers').parentElement).toHaveTextContent('1'));
 mocks.rpc.mockResolvedValue({data:{...snapshot,customers:[{...customer,plan_name:'Unlimited'}],subscriptions:[{...sub,plan_name:'Unlimited'}]},error:null});fireEvent(window,new Event('focus'));await waitFor(()=>expect(screen.getByText('Ultimate customers').parentElement).toHaveTextContent('1'));expect(screen.getByText('Essential customers').parentElement).toHaveTextContent('0');
});
it('offers 7-day trial and filters only currently eligible authoritative trials, retaining legacy rows under All plans',async()=>{
 clearAllCaches();mocks.rpc.mockReset();const now=Date.now(),day=864e5,date=(days:number)=>new Date(now+days*day).toISOString();
 const names=['Current trial','Expired trial','Legacy Starter','Paid upgrade','Pending profile'];
 const customers=names.map((full_name,i)=>({...snapshot.customers[0],id:'trial-case-'+i,full_name,plan_name:i===3?'Essential':'Starter',identity_state:i===4?'missing_profile':'complete',auth_record_exists:true,profile_record_exists:i!==4}));
 const sub=(i:number,extra={})=>({...snapshot.subscriptions[0],id:'trial-sub-'+i,user_id:customers[i].id,plan_name:'Starter Trial',subscription_status:'trialing',started_at:date(-2),expires_at:date(5),created_at:date(-2),...extra});
 const subscriptions=[sub(0),sub(1,{expires_at:date(-1)}),sub(3),sub(3,{id:'paid-upgrade',created_at:date(-1),plan_name:'Essential',subscription_status:'active'}),sub(4)];
 mocks.rpc.mockResolvedValue({data:{...snapshot,customers,subscriptions,lifecycle:[]},error:null});render(<MemoryRouter><AdminCustomersPage/></MemoryRouter>);
 await screen.findByText('Current trial',{selector:'strong'});const plan=screen.getByLabelText('Plan');
 expect(within(plan).getByRole('option',{name:'7-day trial'})).toBeInTheDocument();expect(within(plan).queryByRole('option',{name:'Starter',exact:true})).toBeNull();
 fireEvent.change(plan,{target:{value:'current-trial'}});let database=within(screen.getByRole('region',{name:'Customer database'}));
 expect(database.getByText('Current trial',{selector:'strong'})).toBeVisible();for(const name of names.slice(1))expect(database.queryByText(name,{selector:'strong'})).toBeNull();
 fireEvent.change(screen.getByLabelText('Customer type'),{target:{value:'vendor'}});expect(database.getByText('No customers match these filters.')).toBeVisible();
 fireEvent.change(screen.getByLabelText('Customer type'),{target:{value:'all'}});fireEvent.change(plan,{target:{value:'Essential'}});expect(database.getByText('Paid upgrade',{selector:'strong'})).toBeVisible();
 fireEvent.change(plan,{target:{value:'all'}});expect(database.getByText('Legacy Starter',{selector:'strong'})).toBeVisible();expect(database.getAllByText('Starter').length).toBeGreaterThan(0);
 expect(mocks.invoke).not.toHaveBeenCalled();
});
