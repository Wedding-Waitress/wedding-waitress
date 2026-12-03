// Top-level attachment downloads preserve the current document. Hidden frames are unreliable on iOS.
export async function downloadGuestOriginal(url:string,filenameHint:string){
 const signed=new URL(url,window.location.href);if(!['https:','http:'].includes(signed.protocol))throw Error('Invalid download URL');
 const storage=signed.pathname.startsWith('/storage/v1/object/sign/');
 if(storage||signed.pathname.startsWith('/gallery-original/')||signed.pathname.endsWith('/functions/v1/video-wishes-media'))signed.searchParams.set('download',filenameHint||'download');
 const response=await fetch(signed.toString(),{method:'HEAD'});if(!response.ok)throw Error('DOWNLOAD_UNAVAILABLE');
 const disposition=response.headers.get('content-disposition');
 if(!storage&&(!disposition||!/^attachment/i.test(disposition)))throw Error('ATTACHMENT_UNAVAILABLE');
 const anchor=document.createElement('a');anchor.href=signed.toString();anchor.download=filenameHint||'download';anchor.target='_self';document.body.append(anchor);anchor.click();anchor.remove();
}
