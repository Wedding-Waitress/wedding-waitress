import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { AdminPromotions } from './AdminPromotions';
const invoke=vi.hoisted(()=>vi.fn());
vi.mock('@/integrations/supabase/client',()=>({supabase:{functions:{invoke}}}));
const campaign={id:'expo-fixture',campaign_name:'Wedding & Bride Expo 2027',code:'W&BEXPO27',percent_off:50,audience:'general',usage_limit:100,active:true,audience_version:2,expiry_version:1,expiry_date:null,expires_at:null,used:0,reserved:0,remaining:100};
const change=(label:string,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}});
const fill=()=>{change('Campaign name',campaign.campaign_name);change('Promo code',campaign.code);change('Usage limit','100');};
beforeEach(()=>{invoke.mockReset();sessionStorage.clear();});
it('automatically loads existing campaigns on mount and remount',async()=>{
 invoke.mockResolvedValue({data:{success:true,data:[campaign]}});
 const one=render(<AdminPromotions/>);expect(await screen.findByText('W&BEXPO27')).toBeInTheDocument();
 expect(invoke).toHaveBeenCalledTimes(1);expect(invoke.mock.calls[0][1].body.action).toBe('list');
 one.unmount();render(<AdminPromotions/>);expect(await screen.findByText('W&BEXPO27')).toBeInTheDocument();expect(invoke).toHaveBeenCalledTimes(2);
});
it('has loading, retry and empty states without clearing entered fields',async()=>{
 let resolve!:(value:unknown)=>void;invoke.mockImplementationOnce(()=>new Promise(done=>resolve=done));
 render(<AdminPromotions/>);expect(screen.getByText('Loading campaigns…')).toBeInTheDocument();fill();
 await act(async()=>resolve({error:new Error('offline')}));expect(screen.getByRole('alert')).toHaveTextContent('unavailable');
 invoke.mockResolvedValueOnce({data:{success:true,data:[]}});fireEvent.click(screen.getByRole('button',{name:'Try loading campaigns again'}));
 expect(await screen.findByText('No campaigns have been created yet.')).toBeInTheDocument();expect(screen.getByLabelText('Promo code')).toHaveValue('W&BEXPO27');
});
it('creates the exact Expo campaign once, displays it immediately and reloads it',async()=>{
 const records:unknown[]=[];invoke.mockImplementation(async(_name,{body})=>{
  if(body.action==='list')return {data:{success:true,data:[...records]}};
  records.push(campaign);return {data:{success:true,data:campaign}};
 });
 const view=render(<AdminPromotions/>);await screen.findByText('No campaigns have been created yet.');fill();
 const form=screen.getByLabelText('Promo code').closest('form')!;fireEvent.submit(form);fireEvent.submit(form);
 expect(await screen.findByText('W&BEXPO27')).toBeInTheDocument();expect(records).toHaveLength(1);
 expect(invoke).toHaveBeenCalledWith('admin-promotions',{body:expect.objectContaining({campaign_name:campaign.campaign_name,code:campaign.code,percent_off:50,audience:'general',usage_limit:100,expiry_date:null})});
 view.unmount();render(<AdminPromotions/>);expect(await screen.findByText('W&BEXPO27')).toBeInTheDocument();
});
it('places invalid code and server duplicate errors at the code field and preserves values',async()=>{
 invoke.mockResolvedValueOnce({data:{success:true,data:[]}});render(<AdminPromotions/>);await screen.findByText('No campaigns have been created yet.');fill();change('Promo code','BAD<CODE');
 fireEvent.submit(screen.getByLabelText('Promo code').closest('form')!);
 expect(screen.getByRole('alert').id).toBe('promotion-code-error');expect(screen.getByLabelText('Campaign name')).toHaveValue(campaign.campaign_name);expect(invoke).toHaveBeenCalledTimes(1);
 change('Promo code',campaign.code);invoke.mockResolvedValueOnce({data:{field:'code',error:'That promo code already exists.'}});fireEvent.submit(screen.getByLabelText('Promo code').closest('form')!);
 expect(await screen.findByText('That promo code already exists.')).toHaveAttribute('id','promotion-code-error');expect(screen.getByLabelText('Promo code')).toHaveValue(campaign.code);
});
it('shows unchanged full prices, selected discounted prices and actual GST totals',async()=>{
 invoke.mockResolvedValue({data:{success:true,data:[]}});render(<AdminPromotions/>);
 const card=screen.getByText('Essential',{selector:'strong'}).parentElement!;
 expect(within(card).getByText('Full price: AU$199.00 excluding GST')).toBeInTheDocument();
 expect(within(card).getByText('After 50% discount: AU$99.50 excluding GST')).toBeInTheDocument();
 expect(within(card).getByText('GST (10%): AU$9.95')).toBeInTheDocument();expect(within(card).getByText('Checkout total: AU$109.45 including GST')).toBeInTheDocument();
 change('Discount (%)','25');expect(within(card).getByText('After 25% discount: AU$149.25 excluding GST')).toBeInTheDocument();
 expect(screen.getByText('Full price: AU$249.00 excluding GST')).toBeInTheDocument();expect(screen.getByText('Full price: AU$299.00 excluding GST')).toBeInTheDocument();
 await screen.findByText('No campaigns have been created yet.');
});

it('merges a created campaign with existing records when the initial list response arrives late',async()=>{
 let finish!:(value:unknown)=>void;invoke.mockImplementationOnce(()=>new Promise(resolve=>finish=resolve)).mockResolvedValueOnce({data:{success:true,data:campaign}});
 render(<AdminPromotions/>);fill();fireEvent.submit(screen.getByLabelText('Promo code').closest('form')!);await screen.findByText('W&BEXPO27');
 await act(async()=>finish({data:{success:true,data:[{...campaign,id:'old',code:'EXISTING',campaign_name:'Existing campaign'}]}}));
 expect(screen.getByText('W&BEXPO27')).toBeInTheDocument();expect(screen.getByText('Existing campaign')).toBeInTheDocument();expect(screen.getAllByRole('listitem')).toHaveLength(2);
});
