import React from 'react';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import copy from '@/i18n/locales/en/common.json';
import {GuestSaveOriginal} from './GuestSaveOriginal';
const mocks=vi.hoisted(()=>({prepare:vi.fn(),download:vi.fn()}));
vi.mock('@/lib/prepareOriginalFile',()=>({MAX_NATIVE_SAVE_BYTES:32*1024**2,prepareOriginalFile:mocks.prepare}));
vi.mock('./guestOriginalDownload',()=>({downloadGuestOriginal:mocks.download}));
vi.mock('react-i18next',()=>({useTranslation:()=>({t:(key:string)=>key.split('.').reduce((v:any,k)=>v?.[k],copy)||key})}));
const item={id:'same-photo',kind:'photo',mime_type:'image/jpeg',signed_url:'original.jpg',byte_size:2800000} as any;
beforeEach(()=>{mocks.prepare.mockReset().mockResolvedValue(new File(['original'],'photo.jpg',{type:'image/jpeg'}));mocks.download.mockReset();Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:vi.fn().mockRejectedValue(new DOMException('Cancelled','AbortError'))});});
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('prepares an original then opens native file sharing directly on the next tap; cancellation retains the panel',async()=>{
 render(<GuestSaveOriginal item={item} filename="photo.jpg" onClose={()=>{}}/>);
 fireEvent.click(screen.getByRole('button',{name:copy.mediaMobile.prepare}));
 fireEvent.click(await screen.findByRole('button',{name:copy.mediaMobile.nativeSave}));
 expect(navigator.share).toHaveBeenCalledTimes(1);expect(vi.mocked(navigator.share).mock.calls[0][0]?.files?.[0].name).toBe('photo.jpg');
 await waitFor(()=>expect(screen.queryByRole('alert')).toBeNull());expect(screen.getByRole('dialog')).toBeInTheDocument();
});
it('keeps a large video out of native file buffers and offers an attachment download',()=>{
 render(<GuestSaveOriginal item={{...item,kind:'video',byte_size:2*1024**3}} filename="original.mov" onClose={()=>{}}/>);
 expect(screen.queryByRole('button',{name:copy.mediaMobile.prepare})).toBeNull();fireEvent.click(screen.getByRole('button',{name:copy.mediaMobile.files}));
 expect(mocks.prepare).not.toHaveBeenCalled();expect(mocks.download).toHaveBeenCalledWith('original.jpg','original.mov');expect(screen.getByRole('dialog')).toBeInTheDocument();
});
it('aborts preparation on close and restores focus to the gallery control',()=>{
 let signal:AbortSignal|undefined;mocks.prepare.mockImplementation((_u,_n,_m,s)=>{signal=s;return new Promise(()=>{});});
 const trigger=document.createElement('button');document.body.append(trigger);trigger.focus();
 const view=render(<GuestSaveOriginal item={item} filename="photo.jpg" onClose={()=>view.unmount()}/>);
 fireEvent.click(screen.getByRole('button',{name:copy.mediaMobile.prepare}));fireEvent.click(screen.getByRole('button',{name:copy.close}));
 expect(signal?.aborted).toBe(true);expect(trigger).toHaveFocus();trigger.remove();
});
