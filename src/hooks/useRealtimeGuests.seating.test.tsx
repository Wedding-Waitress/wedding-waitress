import {act,renderHook,waitFor,cleanup} from '@testing-library/react';
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
const mock=vi.hoisted(()=>({save:vi.fn(),read:vi.fn(),toast:vi.fn()}));
vi.mock('@/lib/tableSeatingPersistence',()=>({saveTableSeating:mock.save,isTableSeatingBusy:()=>false}));
vi.mock('@/lib/headTableMovePersistence',()=>({isHeadTableMoveActive:()=>false}));
vi.mock('@/hooks/use-toast',()=>({useToast:()=>({toast:mock.toast})}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{from:()=>{const q={select:()=>q,eq:()=>q,order:()=>mock.read()};return q;},channel:()=>{const c={on:()=>c,subscribe:()=>c};return c;},removeChannel:vi.fn()}}));
import {useRealtimeGuests} from './useRealtimeGuests';
const before={id:'one',event_id:'event',user_id:'owner',first_name:'Ava',table_id:'source',table_no:1,seat_no:1,assigned:true};
const after={...before,table_id:'head',table_no:null,seat_no:3};
const plan={eventId:'event',ownerId:'owner',heads:[],guests:[{before,after}]};
beforeEach(()=>{mock.save.mockReset();mock.read.mockReset().mockResolvedValue({data:[before],error:null});mock.toast.mockReset();});
afterEach(cleanup);
describe('pending seating display',()=>{
 it.each(['move','reorder'] as const)('shows a validated %s before writes finish, and announces success afterwards',async operation=>{
  let finish!:(ok:boolean)=>void;mock.save.mockImplementation(async(_e,_a,_current,preview)=>{preview(plan);return new Promise<boolean>(resolve=>finish=resolve);});
  const {result}=renderHook(()=>useRealtimeGuests('event'));await waitFor(()=>expect(result.current.guests).toHaveLength(1));
  let saving!:Promise<boolean>;act(()=>{saving=operation==='move'?result.current.moveGuest({guestId:'one',sourceTableId:'source',destTableId:'head',destTableNo:null,guestName:'Ava'}):result.current.reorderGuestsWithSeats('head',['one']);});
  expect(result.current.guests[0]).toMatchObject(after);expect(mock.toast).not.toHaveBeenCalled();
  mock.read.mockResolvedValue({data:[after],error:null});await act(async()=>{finish(true);expect(await saving).toBe(true);});
  expect(result.current.guests[0]).toMatchObject(after);expect(mock.toast).toHaveBeenCalledTimes(1);
 });
 it('restores seating after a failed save even when the recovery read also fails',async()=>{
  let fail!:(error:Error)=>void;mock.save.mockImplementation(async(_e,_a,_current,preview)=>{preview(plan);return new Promise((_resolve,reject)=>fail=reject);});
  const {result}=renderHook(()=>useRealtimeGuests('event'));await waitFor(()=>expect(result.current.guests).toHaveLength(1));
  let saving!:Promise<boolean>;act(()=>{saving=result.current.moveGuest({guestId:'one',sourceTableId:'source',destTableId:'head',destTableNo:null,guestName:'Ava'});});
  expect(result.current.guests[0].table_id).toBe('head');mock.read.mockResolvedValue({data:null,error:new Error('offline')});
  await act(async()=>{fail(new Error('save failed'));expect(await saving).toBe(false);});
  expect(result.current.guests[0]).toMatchObject(before);expect(mock.toast.mock.calls.some(([m])=>m.title==='Guest moved successfully')).toBe(false);
 });
 it('ignores a pending preview or completion after switching events',async()=>{
  let finish!:(ok:boolean)=>void;let preview!:(p:any)=>void;
  mock.save.mockImplementation(async(_e,_a,_c,show)=>{preview=show;return new Promise<boolean>(resolve=>finish=resolve);});
  const {result,rerender}=renderHook(({event})=>useRealtimeGuests(event),{initialProps:{event:'event'}});
  await waitFor(()=>expect(result.current.guests).toHaveLength(1));let saving!:Promise<boolean>;
  act(()=>{saving=result.current.moveGuest({guestId:'one',sourceTableId:'source',destTableId:'head',destTableNo:null,guestName:'Ava'});});
  const other={...before,id:'other-guest',event_id:'other'};mock.read.mockResolvedValue({data:[other],error:null});
  rerender({event:'other'});await waitFor(()=>expect(result.current.guests[0]?.id).toBe('other-guest'));
  act(()=>preview(plan));expect(result.current.guests[0]).toMatchObject(other);
  await act(async()=>{finish(true);await saving;});expect(result.current.guests[0]).toMatchObject(other);expect(mock.toast).not.toHaveBeenCalled();
 });
});
it('ignores a stale guest read that finishes after a validated seating preview',async()=>{
 let resolveOld!:(value:any)=>void;let finish!:(value:boolean)=>void;
 const {result}=renderHook(()=>useRealtimeGuests('event'));await waitFor(()=>expect(result.current.guests).toHaveLength(1));
 mock.read.mockImplementationOnce(()=>new Promise(resolve=>resolveOld=resolve));let read!:Promise<void>;
 act(()=>{read=result.current.refetchGuests();});
 mock.save.mockImplementation(async(_e,_a,_current,preview)=>{preview(plan);return new Promise<boolean>(resolve=>finish=resolve);});let saving!:Promise<boolean>;
 act(()=>{saving=result.current.moveGuest({guestId:'one',sourceTableId:'source',destTableId:'head',destTableNo:null,guestName:'Ava'});});
 await act(async()=>{resolveOld({data:[before],error:null});await read;});expect(result.current.guests[0]).toMatchObject(after);
 mock.read.mockResolvedValue({data:[after],error:null});await act(async()=>{finish(true);await saving;});expect(result.current.guests[0]).toMatchObject(after);
});
