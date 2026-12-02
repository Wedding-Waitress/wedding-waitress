import {afterEach,beforeEach,expect,it,vi} from 'vitest';import {downloadGuestOriginal} from './guestOriginalDownload';
beforeEach(()=>vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,headers:new Headers({'content-disposition':'attachment'})})));afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
it('streams a signed original with a HEAD check and a direct attachment, without buffering bytes or opening a blank tab',async()=>{
 let link!:HTMLAnchorElement;vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(function(){link=this;});await downloadGuestOriginal('https://example.supabase.co/storage/v1/object/sign/event-media/original.mov?token=signed','Original.mov');const url=new URL(link.href);expect(url.searchParams.get('download')).toBe('Original.mov');expect(url.searchParams.get('token')).toBe('signed');expect(link.target).toBe('_self');expect(document.querySelector('iframe[data-gallery-download]')).toBeNull();expect(fetch).toHaveBeenCalledWith(expect.any(String),{method:'HEAD'});
});
it('does not navigate away when the original is unavailable',async()=>{
 vi.mocked(fetch).mockResolvedValue({ok:false} as Response);const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});await expect(downloadGuestOriginal('https://example.invalid/media','photo.jpg')).rejects.toThrow('DOWNLOAD_UNAVAILABLE');expect(click).not.toHaveBeenCalled();
});
it('retains the authorization grant when requesting an attachment from a supported proxy',async()=>{
 let link!:HTMLAnchorElement;vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(function(){link=this;});await downloadGuestOriginal('https://example.supabase.co/functions/v1/video-wishes-media?access=grant','original.mov');const url=new URL(link.href);expect(url.searchParams.get('access')).toBe('grant');expect(url.searchParams.get('download')).toBe('original.mov');expect(link.target).toBe('_self');
});
