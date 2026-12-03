import React from 'react';import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';import {afterEach,beforeEach,expect,it,vi} from 'vitest';import copy from '@/i18n/locales/en/common.json';import {GuestSaveOriginal,useGuestOriginalSave} from './GuestSaveOriginal';
const mocks=vi.hoisted(()=>({prepare:vi.fn(),download:vi.fn()}));vi.mock('@/lib/prepareOriginalFile',()=>({prepareOriginalFile:mocks.prepare}));vi.mock('./guestOriginalDownload',()=>({downloadGuestOriginal:mocks.download}));vi.mock('react-i18next',()=>({useTranslation:()=>({t:(key:string)=>key.split('.').reduce((v:any,k)=>v?.[k],copy)||key})}));
const item={id:'same-photo',kind:'photo',mime_type:'image/jpeg',signed_url:'original.jpg'} as any;
function Harness({media=item,prefetch=true}:{media?:any;prefetch?:boolean}){const saving=useGuestOriginalSave(media,'photo.jpg',prefetch);return <><button onClick={saving.save}>Download original</button><GuestSaveOriginal saving={saving}/></>;}
beforeEach(()=>{mocks.prepare.mockReset().mockResolvedValue(new File(['original'],'photo.jpg',{type:'image/jpeg'}));mocks.download.mockReset().mockResolvedValue(undefined);Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:vi.fn().mockRejectedValue(new DOMException('Cancelled','AbortError'))});Object.defineProperty(navigator,'userActivation',{configurable:true,value:{isActive:true}});});afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('opens native file sharing on the download tap after background preparation, without an intermediate dialog',async()=>{
 render(<Harness/>);await act(async()=>{});fireEvent.click(screen.getByRole('button',{name:'Download original'}));expect(navigator.share).toHaveBeenCalledTimes(1);expect(vi.mocked(navigator.share).mock.calls[0][0]?.files?.[0].name).toBe('photo.jpg');expect(screen.queryByRole('dialog')).toBeNull();await act(async()=>{});expect(screen.queryByRole('alert')).toBeNull();
});
it('keeps a large video out of file buffers and uses a streaming attachment fallback',async()=>{
 mocks.prepare.mockRejectedValue(Error('FILE_TOO_LARGE'));render(<Harness media={{...item,kind:'video',byte_size:2*1024**3}}/>);expect(mocks.prepare).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Download original'}));await waitFor(()=>expect(mocks.download).toHaveBeenCalledWith('original.jpg','photo.jpg'));expect(navigator.share).not.toHaveBeenCalled();expect(screen.queryByRole('dialog')).toBeNull();
});
it('aborts original preparation when the viewer closes',()=>{
 let signal:AbortSignal|undefined;mocks.prepare.mockImplementation((_u,_n,_m,s)=>{signal=s;return new Promise(()=>{});});const view=render(<Harness/>);view.unmount();expect(signal?.aborted).toBe(true);
});
it('ignores a late original when the guest has moved to another photograph',async()=>{
 let finish!:(file:File)=>void;mocks.prepare.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;})).mockImplementation(()=>new Promise(()=>{}));const view=render(<Harness/>);fireEvent.click(screen.getByRole('button',{name:'Download original'}));view.rerender(<Harness media={{...item,id:'next-photo'}}/>);await act(async()=>finish(new File(['old'],'old.jpg',{type:'image/jpeg'})));expect(navigator.share).not.toHaveBeenCalled();
});
it('uses one inline retry gesture when file loading outlasts native user activation',async()=>{
 Object.defineProperty(navigator,'userActivation',{configurable:true,value:{isActive:false}});render(<Harness prefetch={false}/>);fireEvent.click(screen.getByRole('button',{name:'Download original'}));await screen.findByRole('button',{name:copy.mediaMobile.saveTitle});expect(navigator.share).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:copy.mediaMobile.saveTitle}));expect(navigator.share).toHaveBeenCalledTimes(1);expect(screen.queryByRole('dialog')).toBeNull();
});
it('does not prefetch original files during a slideshow',async()=>{
 render(<Harness prefetch={false}/>);await act(async()=>{});expect(mocks.prepare).not.toHaveBeenCalled();
});
it('waits for the visible original image before preparing its share file',async()=>{
 const view=render(<><img data-gallery-original-photo src="original.jpg" alt="Memory"/><Harness/></>);await act(async()=>{});expect(mocks.prepare).not.toHaveBeenCalled();fireEvent.load(screen.getByRole('img'));await waitFor(()=>expect(mocks.prepare).toHaveBeenCalledTimes(1));view.unmount();
});

it('keeps an explicit original-file fallback when the native sheet returns without proving a Photos save',async()=>{
 Object.defineProperty(navigator,'share',{configurable:true,value:vi.fn().mockResolvedValue(undefined)});render(<Harness/>);await act(async()=>{});fireEvent.click(screen.getByRole('button',{name:'Download original'}));await act(async()=>{});fireEvent.click(screen.getByRole('button',{name:copy.mediaMobile.files}));await waitFor(()=>expect(mocks.download).toHaveBeenCalledWith('original.jpg','photo.jpg'));expect(navigator.share).toHaveBeenCalledTimes(1);expect(screen.queryByRole('dialog')).toBeNull();expect(screen.queryByText(/saved successfully/i)).toBeNull();
});
it('allows the file fallback even if the browser never settles its native share promise',async()=>{
 Object.defineProperty(navigator,'share',{configurable:true,value:vi.fn().mockImplementation(()=>new Promise(()=>{}))});render(<Harness/>);await act(async()=>{});fireEvent.click(screen.getByRole('button',{name:'Download original'}));const fallback=screen.getByRole('button',{name:copy.mediaMobile.files});expect(fallback).not.toBeDisabled();fireEvent.click(fallback);await waitFor(()=>expect(mocks.download).toHaveBeenCalledTimes(1));expect(navigator.share).toHaveBeenCalledTimes(1);
});
it('ignores a failed file fallback after the guest moves to another photograph',async()=>{
 let fail!:(error:Error)=>void;mocks.download.mockImplementation(()=>new Promise((_resolve,reject)=>{fail=reject;}));const view=render(<Harness/>);await act(async()=>{});fireEvent.click(screen.getByRole('button',{name:'Download original'}));fireEvent.click(screen.getByRole('button',{name:copy.mediaMobile.files}));view.rerender(<Harness media={{...item,id:'next-photo'}}/>);await act(async()=>fail(Error('late download error')));expect(screen.queryByRole('button',{name:copy.mediaMobile.files})).toBeNull();expect(screen.queryByRole('button',{name:'Retry'})).toBeNull();
});
