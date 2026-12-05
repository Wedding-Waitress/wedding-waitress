import {act,renderHook,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {useMediaDeletionPermission} from './useMediaDeletionPermission';
const mocks=vi.hoisted(()=>({getUser:vi.fn(),rpc:vi.fn(),onAuthStateChange:vi.fn(),listener:null as null|((event:string,session:unknown)=>void)}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{auth:{getUser:mocks.getUser,onAuthStateChange:mocks.onAuthStateChange},rpc:mocks.rpc}}));
beforeEach(()=>{mocks.getUser.mockReset().mockResolvedValue({data:{user:{id:'owner'}},error:null});mocks.rpc.mockReset().mockResolvedValue({data:true,error:null});mocks.onAuthStateChange.mockImplementation(fn=>{mocks.listener=fn;return{data:{subscription:{unsubscribe:vi.fn()}}};});});
afterEach(()=>vi.useRealTimers());
it('hides controls until both identity and authoritative permission are confirmed',async()=>{
 let resolve!:(v:unknown)=>void;mocks.rpc.mockImplementation(()=>new Promise(r=>{resolve=r;}));const {result}=renderHook(()=>useMediaDeletionPermission(null,'event-link'));
 expect(result.current).toBe(false);await waitFor(()=>expect(mocks.rpc).toHaveBeenCalled());expect(result.current).toBe(false);
 await act(async()=>resolve({data:true,error:null}));expect(result.current).toBe(true);
 act(()=>mocks.listener?.('SIGNED_OUT',null));expect(result.current).toBe(false);
});
it.each(['guest','team','staff','collaborator','original-uploader','unrelated-account'])('denies %s when the server refuses permission',async()=>{mocks.rpc.mockResolvedValue({data:false,error:null});const{result}=renderHook(()=>useMediaDeletionPermission('event'));await waitFor(()=>expect(mocks.rpc).toHaveBeenCalled());expect(result.current).toBe(false);});
it('does not ask for authentication on public guest access',async()=>{mocks.getUser.mockResolvedValue({data:{user:null},error:null});const{result}=renderHook(()=>useMediaDeletionPermission(null,'link'));await act(async()=>new Promise(r=>setTimeout(r,10)));expect(result.current).toBe(false);expect(mocks.rpc).not.toHaveBeenCalled();});
it('removes a grant immediately when changing the event and on expired admin verification',async()=>{const{result,rerender}=renderHook(({id})=>useMediaDeletionPermission(id),{initialProps:{id:'one'}});await waitFor(()=>expect(result.current).toBe(true));mocks.rpc.mockResolvedValue({data:false,error:null});rerender({id:'two'});expect(result.current).toBe(false);await waitFor(()=>expect(mocks.rpc).toHaveBeenCalledWith('event_media_delete_permission',{_event_id:'two',_gallery_token:null}));window.dispatchEvent(new Event('ww-admin-verification-expired'));expect(result.current).toBe(false);});
it('discards a late permission response after logout',async()=>{let resolve!:(v:unknown)=>void;mocks.rpc.mockImplementation(()=>new Promise(r=>{resolve=r;}));const{result}=renderHook(()=>useMediaDeletionPermission('event'));await waitFor(()=>expect(mocks.rpc).toHaveBeenCalled());act(()=>mocks.listener?.('SIGNED_OUT',null));await act(async()=>resolve({data:true,error:null}));expect(result.current).toBe(false);});
