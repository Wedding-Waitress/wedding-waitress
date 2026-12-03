import {afterEach,expect,it,vi} from 'vitest';
import {prepareOriginalFile,MAX_NATIVE_SAVE_BYTES} from './prepareOriginalFile';
afterEach(()=>vi.unstubAllGlobals());
function body(chunks:Uint8Array[],length?:number){return {ok:true,headers:new Headers(length===undefined?{}:{'content-length':String(length),'content-type':'image/jpeg'}),body:new ReadableStream({start(c){chunks.forEach(chunk=>c.enqueue(chunk));c.close();}})};}
it('keeps the original name, MIME and bytes for supported native file saving',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(body([new Uint8Array([255,216,255,1,2,3])],6)));
 const file=await prepareOriginalFile('original','photo.jpg','image/jpeg',new AbortController().signal);
 expect(file.name).toBe('photo.jpg');expect(file.type).toBe('image/jpeg');expect(file.size).toBe(6);
 const bytes=await new Promise<ArrayBuffer>(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result as ArrayBuffer);r.readAsArrayBuffer(file);});expect([...new Uint8Array(bytes)]).toEqual([255,216,255,1,2,3]);
});
it('rejects a 2 GB declared original before reading its body into memory',async()=>{
 const response=body([],2*1024**3);const cancel=vi.spyOn(response.body,'cancel');vi.stubGlobal('fetch',vi.fn().mockResolvedValue(response));
 await expect(prepareOriginalFile('original','video.mov','video/quicktime',new AbortController().signal)).rejects.toThrow('FILE_TOO_LARGE');expect(cancel).toHaveBeenCalled();
});
it('caps streamed bytes even when Content-Length is missing or false',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(body([new Uint8Array(MAX_NATIVE_SAVE_BYTES),new Uint8Array([1])])));
 await expect(prepareOriginalFile('original','video.mov','video/quicktime',new AbortController().signal)).rejects.toThrow('FILE_TOO_LARGE');
});
it('does not prepare error responses as downloadable media',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:false}));await expect(prepareOriginalFile('original','photo.jpg','image/jpeg',new AbortController().signal)).rejects.toThrow('DOWNLOAD_UNAVAILABLE');
});

it('normalizes a generic storage response to the declared JPEG type without changing bytes',async()=>{
 const response=body([new Uint8Array([255,216,255,1,2,3])],6);response.headers.set('content-type','application/octet-stream');vi.stubGlobal('fetch',vi.fn().mockResolvedValue(response));const file=await prepareOriginalFile('original','photo.jpeg','image/jpeg',new AbortController().signal);expect(file.type).toBe('image/jpeg');expect(file.size).toBe(6);
});
it('rejects non-image response bytes rather than passing an invalid photograph to the native save menu',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(body([new Uint8Array([1,2,3])],3)));await expect(prepareOriginalFile('original','photo.jpg','image/jpeg',new AbortController().signal)).rejects.toThrow('INVALID_IMAGE');
});

it('prepares original files when older AbortSignal instances have no throwIfAborted method',async()=>{const signal=new AbortController().signal;Object.defineProperty(signal,'throwIfAborted',{value:undefined});vi.stubGlobal('fetch',vi.fn().mockResolvedValue(body([new Uint8Array([255,216,255,1])],4)));const file=await prepareOriginalFile('original','photo.jpg','image/jpeg',signal);expect(file.size).toBe(4);expect(file.type).toBe('image/jpeg');});
