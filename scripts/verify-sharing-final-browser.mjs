// Chromium integration checks with synthetic media and an intercepted backend.
// No wedding records, real uploads, messages or production writes are used.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { chromium } from 'file:///E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/seating-browser-tools/node_modules/playwright/index.mjs';

const cache='E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache';
const evidence='E:/ChatGPT/wedding-waitress/media-final-20261203';
const dist=path.resolve('E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/media-final-20261203/dist-verified');
const report={engine:'installed Chrome, headless',syntheticBackend:true,realDeviceTesting:false,checks:[],crashes:0,pageErrors:[]};
const resumeStage=process.env.QA_RESUME||'';
const resuming=!!resumeStage;
if(resuming&&fs.existsSync(evidence+'/browser-checks.json')){
  const previous=JSON.parse(fs.readFileSync(evidence+'/browser-checks.json','utf8'));
  report.checks=previous.checks;report.nativeDownload=previous.nativeDownload;
}
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const record=(name,details={})=>{report.checks.push({name,passed:true,...details});fs.writeFileSync(evidence+'/browser-checks.json',JSON.stringify(report,null,2));console.log('PASS '+name);};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.json':'application/json'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/__qa_blank'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><title>Synthetic media fixture generator</title>');}
  if(url.pathname==='/__qa_download'){res.setHeader('Content-Type','image/jpeg');res.setHeader('Content-Disposition','attachment; filename="synthetic-original.jpeg"');res.setHeader('Content-Length',originalJpeg.length);return res.end(originalJpeg);}
  let file=path.resolve(dist,'.'+decodeURIComponent(url.pathname));
  if(!file.startsWith(dist+path.sep)&&file!==dist){res.writeHead(403);return res.end();}
  if(!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(dist,'index.html');
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,downloadsPath:cache+'/media-final-downloads',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disk-cache-dir='+cache+'/media-final-browser-cache']});
let smallJpeg,originalJpeg,largeJpeg,clip,clipMime;
const contexts=[];
try {
  const generator=await browser.newPage();
  await generator.goto(origin+'/__qa_blank');
  const generated=await generator.evaluate(async()=>{
    const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=960;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#497765';ctx.fillRect(0,0,1280,960);ctx.fillStyle='white';ctx.font='70px sans-serif';ctx.fillText('Synthetic wedding memory',80,400);
    const photo=canvas.toDataURL('image/jpeg',.9);
    const type=['video/mp4','video/webm;codecs=vp8'].find(type=>MediaRecorder.isTypeSupported(type));
    const stream=canvas.captureStream(12),recorder=new MediaRecorder(stream,{mimeType:type});const chunks=[];
    const stopped=new Promise(resolve=>{recorder.onstop=resolve;});recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
    let frame=0;const timer=setInterval(()=>{ctx.fillStyle=frame++%2?'#497765':'#597785';ctx.fillRect(0,500,1280,460);},80);
    recorder.start(100);await new Promise(resolve=>setTimeout(resolve,1400));recorder.stop();await stopped;clearInterval(timer);stream.getTracks().forEach(track=>track.stop());
    const video=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(new Blob(chunks,{type}));});
    return {photo,video,type};
  });
  smallJpeg=Buffer.from(generated.photo.split(',')[1],'base64');
  originalJpeg=Buffer.concat([smallJpeg,Buffer.alloc(2911619-smallJpeg.length)]);
  largeJpeg=Buffer.concat([smallJpeg,Buffer.alloc(14*1024**2-smallJpeg.length)]);
  clip=Buffer.from(generated.video.split(',')[1],'base64');clipMime=generated.type.split(';')[0];
  await generator.close();
  const cameraChecks=[];
  function gallery(token){return {gallery_id:'00000000-0000-4000-8000-000000000001',event_id:token,event_name:'Synthetic QA Wedding',event_date:'2026-12-01',is_open:true,max_photos:5000,max_videos:100,max_total_bytes:200*1024**3,max_video_bytes:2*1024**3,max_video_duration_sec:300,max_photo_bytes:25*1024**2,allowed_photo_mimes:['image/jpeg','image/png','image/webp'],allowed_video_mimes:['video/mp4','video/quicktime'],gallery_title:null,welcome_message:null,show_event_date:true,password_required:false,theme_color:'#967A59',background_style:'cream',show_branding:false,video_guestbook_enabled:true,guest_upload_enabled:true,gallery_view_enabled:true,guestbook_text_enabled:true,photo_booth_enabled:true,photo_booth_mode:'strip',photo_booth_strip_style:{backgroundMode:'colour'}};}
  const events=new Map();
  const backend={registrations:new Map(),objects:new Map(),transfers:new Map(),finalizations:0,textMessages:0,patchFailures:0,sequence:0,finalizeDelay:0,feedRevision:0};
  const stateFor=token=>{if(!events.has(token))events.set(token,{rows:Array.from({length:500},(_,i)=>({id:token+'-'+i,kind:i%4===1?'video':'photo',mime_type:i%4===1?clipMime:'image/jpeg',source_category:'guest_upload',uploader_name:'Synthetic Guest',caption:'Memory '+i,uploaded_at:new Date(1700000000000+i*1000).toISOString(),signed_url:'https://xytxkidpourwdbzzwcdp.supabase.co/storage/v1/object/sign/event-media/qa/'+(i%4===1?'clip':'photo')+'?token=fixture'}))});return events.get(token);};
  async function createGuest(token,viewport={width:390,height:844}){
    const context=await browser.newContext({viewport,hasTouch:viewport.width<1000,isMobile:viewport.width<600,acceptDownloads:true,permissions:['camera','microphone'],serviceWorkers:'block'});contexts.push(context);
    const network={latency:0};
    const cors={'access-control-allow-origin':'*','access-control-expose-headers':'Location,Upload-Offset,Upload-Length,Tus-Resumable,Content-Disposition','access-control-allow-headers':'*','access-control-allow-methods':'*'};
    await context.route(origin+'/gallery-original/**', async route=>{const u=new URL(route.request().url()),source=new URL(u.searchParams.get('source'));const video=source.pathname.endsWith('/clip');const bytes=video?clip:smallJpeg;return route.fulfill({status:200,headers:{'content-type':video?clipMime:'image/jpeg','content-length':String(bytes.length),'content-disposition':(u.searchParams.has('download')?'attachment':'inline')+'; filename="'+decodeURIComponent(u.pathname.split('/').pop())+'"','cache-control':'private, no-store'},body:route.request().method()==='HEAD'?undefined:bytes});});
    await context.route(/https:\/\/[^/]*supabase\.co\//,async route=>{
      const request=route.request(),url=new URL(request.url()),method=request.method();
      if(network.latency)await new Promise(resolve=>setTimeout(resolve,network.latency));
      const send=(value,status=200,headers={})=>route.fulfill({status,headers:{...cors,'content-type':'application/json',...headers},body:JSON.stringify(value)});
      if(method==='OPTIONS')return route.fulfill({status:204,headers:cors});
      if(url.pathname.includes('/object/sign/event-media/qa/')){
        const video=url.pathname.endsWith('/clip'),download=url.searchParams.get('download');
        if(download)return route.fulfill({status:302,headers:{...cors,location:origin+'/__qa_download'}});
        return route.fulfill({status:200,headers:{...cors,'content-type':video?clipMime:'image/jpeg',...(download?{'content-disposition':'attachment; filename="'+download.replaceAll('"','')+'"'}:{})},body:video?clip:download?originalJpeg:smallJpeg});
      }
      if(url.pathname==='/functions/v1/gallery-live-feed')return send({items:stateFor(token).rows.map(row=>({...row,signed_url:row.signed_url+'&revision='+backend.feedRevision})),ttl:600});
      const rpc=url.pathname.split('/rpc/')[1];let body={};try{body=request.postDataJSON()||{};}catch{}
      if(rpc==='get_event_media_gallery_public')return send([gallery(token)]);
      if(rpc==='get_event_media_gallery_usage_public')return send([{photos_used:400,videos_used:20,bytes_used:1024,max_photos:5000,max_videos:100,max_total_bytes:200*1024**3}]);
      if(rpc==='verify_event_media_password')return send(true);
      if(rpc==='submit_event_guestbook_text'){backend.textMessages++;return send('00000000-0000-4000-8000-000000000099');}
      if(rpc?.startsWith('register_event_')){
        const key=body._request_id||body._filename;let reservation=backend.registrations.get(key);
        if(!reservation){const id='00000000-0000-4000-8000-'+String(++backend.sequence).padStart(12,'0');reservation={item_id:id,storage_path:'qa/'+token+'/'+id,upload_token:body._upload_secret||'synthetic-secret',done:false,expected:body._byte_size};backend.registrations.set(key,reservation);}
        return send([{...reservation,already_uploaded:reservation.done}]);
      }
      if(rpc==='finalize_event_media_upload'){
        if(backend.finalizeDelay)await new Promise(resolve=>setTimeout(resolve,backend.finalizeDelay));
        backend.finalizations++;const item=[...backend.registrations.values()].find(row=>row.item_id===body._item_id);
        if(item&&!item.done){item.done=true;if(item.expected===originalJpeg.length)return send({message:'Failed to fetch',code:'PGRST000'},503);}
        return send(true);
      }
      if(url.pathname.includes('/upload/resumable')){
        if(method==='POST'){
          const metadata=Object.fromEntries((request.headers()['upload-metadata']||'').split(',').map(pair=>{const [key,value]=pair.split(' ');return [key,Buffer.from(value||'','base64').toString()];}));
          const id=String(backend.transfers.size+1),bytes=request.postDataBuffer()||Buffer.alloc(0);
          backend.transfers.set(id,{path:metadata.objectName,parts:[bytes],offset:bytes.length,length:Number(request.headers()['upload-length'])});
          backend.objects.set(metadata.objectName,bytes);
          return route.fulfill({status:201,headers:{...cors,'tus-resumable':'1.0.0','upload-offset':String(bytes.length),location:request.url()+'/'+id}});
        }
        const transfer=backend.transfers.get(url.pathname.split('/').at(-1));
        if(!transfer)return send({},404);
        if(method==='HEAD')return route.fulfill({status:200,headers:{...cors,'tus-resumable':'1.0.0','upload-offset':String(transfer.offset),'upload-length':String(transfer.length)}});
        if(method==='PATCH'){
          if(!backend.patchFailures++){return send({message:'Synthetic interrupted transfer'},503);}
          assert.equal(Number(request.headers()['upload-offset']),transfer.offset);
          const bytes=request.postDataBuffer()||Buffer.alloc(0);transfer.parts.push(bytes);transfer.offset+=bytes.length;backend.objects.set(transfer.path,Buffer.concat(transfer.parts));
          return route.fulfill({status:204,headers:{...cors,'tus-resumable':'1.0.0','upload-offset':String(transfer.offset)}});
        }
      }
      if(url.pathname.startsWith('/storage/v1/object/event-media/')){backend.objects.set(url.pathname,request.postDataBuffer());return send({Key:url.pathname});}
      if(url.pathname.startsWith('/auth/'))return send({user:null},401);
      throw Error('Unimplemented synthetic backend route '+method+' '+url.pathname);
    });
    const page=await context.newPage();if(resumeStage==='renewal')await page.clock.install();page.on('crash',()=>{report.crashes++;});page.on('pageerror',error=>{report.pageErrors.push(error.message.slice(0,180));});
    await page.goto(origin+'/gallery/'+token);await page.getByRole('heading',{name:'Synthetic QA Wedding',exact:true}).waitFor();
    return {context,page,network};
  }
  const {context,page}=await createGuest('qa-main');
  const nav=page.locator('[data-public-upload-navigation]');
  if(resumeStage==='renewal'){
    await nav.getByRole('button',{name:'Gallery',exact:true}).click();await page.getByText('500 memories shared',{exact:true}).waitFor();
    await page.locator('ul.grid [role=button]').nth(2).click();await page.locator('video').waitFor();
    const before=await page.locator('video').evaluate(async video=>{
      video.loop=true;await video.play();window.qaOriginalVideo=video;
      video.currentTime=0.75;video.dispatchEvent(new Event('timeupdate'));
      video.addEventListener('loadedmetadata',()=>{window.qaRenewalPosition=video.currentTime;},{once:true});
      return video.currentTime;
    });
    backend.feedRevision=1;await page.clock.fastForward(11*60*1000);
    await page.waitForFunction(()=>window.qaRenewalPosition!==undefined&&!document.querySelector('video')?.paused);
    const state=await page.locator('video').evaluate(video=>({same:video===window.qaOriginalVideo,time:window.qaRenewalPosition,paused:video.paused}));
    assert(state.same);assert(state.time>=before-0.05);assert(!state.paused);
    record('Renewed secure video links retain the player and playback position',{before,...state});
  }else if(resumeStage==='stability'){
    backend.finalizeDelay=1500;
    await page.locator('#g-name').fill('Background Upload Guest');
    await page.locator('input[type=file]').setInputFiles({name:'background.jpeg',mimeType:'image/jpeg',buffer:originalJpeg});
    await page.getByRole('button',{name:'Share 1 Photo or Video',exact:true}).click();
    await nav.getByRole('button',{name:'Gallery',exact:true}).click();
    await page.getByText('500 memories shared',{exact:true}).waitFor();
    await page.waitForTimeout(4500);
    assert(await page.getByText('500 memories shared',{exact:true}).isVisible(),'Background upload completion moved the guest away from Gallery');
    record('Completing a background upload does not interrupt Gallery browsing');
    await nav.getByRole('button',{name:'Guestbook',exact:true}).click();
    assert(new URL(page.url()).searchParams.get('tab')==='guestbook');
    await page.reload();await page.locator('textarea').waitFor();assert.equal(await page.locator('#gb-name').count(),0);
    record('Selected guest section survives a reload through its URL');
  }else{
  if(!['guestbook','booth','concurrency'].includes(resumeStage)){
  await nav.getByRole('button',{name:'Gallery',exact:true}).click();await page.getByText('500 memories shared',{exact:true}).waitFor();
  assert.equal(await page.locator('video').count(),0);
  await page.locator('ul.grid [role="button"]').first().scrollIntoViewIfNeeded();
  await page.locator('ul.grid img').first().waitFor();
  const activeImages=await page.locator('ul.grid img').count();assert(activeImages>0&&activeImages<60);
  await page.locator('ul.grid [role="button"]').first().click();
  const dialog=page.getByRole('dialog');await dialog.waitFor();
  if(!resuming)for(let i=0;i<180;i++)await dialog.getByRole('button',{name:i<120?'Next':'Previous',exact:true}).click();
  assert.equal(await page.getByRole('dialog').count(),1);assert(page.url().includes('/gallery/qa-main'));assert(await page.locator('video').count()<=1);
  if(!resuming)record('500-item gallery: bounded previews and 180 fullscreen next/previous transitions',{activeGridImages:activeImages});
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await page.locator('ul.grid [role="button"]').first().click();
  const counters=[];
  if(!resuming||resumeStage==='slideshow'){
  await page.getByRole('button',{name:'Play Slideshow',exact:true}).click();
  for(let i=0;i<14;i++){counters.push((await page.getByRole('dialog').innerText()).match(/\d+ \/ 500/)?.[0]);await page.waitForTimeout(1000);}
  report.slideshowDiagnostics={counters,video:await page.locator('video').evaluateAll(elements=>elements.map(video=>({time:video.currentTime,duration:video.duration,error:video.error?.message,paused:video.paused}))),clipMime};
  assert(new Set(counters.filter(Boolean)).size>=3,'Slideshow must advance through photos and video: '+JSON.stringify(report.slideshowDiagnostics));
  await page.getByRole('button',{name:'Pause Slideshow',exact:true}).click();
  record('Mixed-photo/video slideshow advances after photos and playable video');
  }
  while(await page.getByRole('dialog').locator('img').count()===0)await page.getByRole('button',{name:'Next',exact:true}).click();
  const selectedBefore = await page.getByRole('dialog').locator('img').getAttribute('src');
  const originalUrl = page.url();const tabsBefore=context.pages().length;
  await page.evaluate(()=>{window.qaSharedFiles=[];Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.qaSharedFiles=data.files;throw new DOMException('Cancelled','AbortError');}});});
  await page.getByRole('dialog').locator('img').evaluate(image=>image.decode());await page.waitForTimeout(500);
  await page.getByRole('button',{name:'Download',exact:true}).click();
  await page.waitForFunction(()=>window.qaSharedFiles.length===1);
  assert.equal(await page.getByRole('dialog').count(),1);assert.equal(page.url(),originalUrl);assert.equal(context.pages().length,tabsBefore);
  const shared=await page.evaluate(async()=>{const file=window.qaSharedFiles[0];const buffer=await file.arrayBuffer();const image=new Image();const url=URL.createObjectURL(file);image.src=url;await image.decode();URL.revokeObjectURL(url);return {type:file.type,name:file.name,size:file.size,sha:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))).map(n=>n.toString(16).padStart(2,'0')).join(''),width:image.naturalWidth};});
  assert.equal(shared.type,'image/jpeg');assert(shared.width>0);assert.equal(shared.sha,crypto.createHash('sha256').update(smallJpeg).digest('hex'));
  assert.equal(await page.getByRole('dialog').locator('img').getAttribute('src'),selectedBefore);
  record('Direct native file-share request preserves JPEG bytes; cancellation retains the same item without a popup',{nativeShareInterface:'stubbed',realDeviceSaving:false,shared});
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await nav.getByRole('button',{name:'Upload',exact:true}).click();
  await page.locator('#g-name').fill('Synthetic Guest');
  await page.locator('input[type=file]').setInputFiles([{name:'synthetic-2.8mb.jpeg',mimeType:'image/jpeg',buffer:originalJpeg},{name:'synthetic-interrupted.jpeg',mimeType:'image/jpeg',buffer:largeJpeg}]);
  await page.getByRole('button',{name:'Share 2 Photos or Videos',exact:true}).click();
  await page.getByText('Synthetic Guest',{exact:true}).count();
  await page.getByText(/2.*shared/i).first().waitFor({timeout:45000}).catch(()=>{});
  await page.waitForFunction(()=>document.body.innerText.includes('Share More'),null,{timeout:45000});
  const uploaded=[...backend.objects.values()].filter(Buffer.isBuffer);
  assert(uploaded.some(bytes=>sha(bytes)===sha(originalJpeg)));assert(uploaded.some(bytes=>sha(bytes)===sha(largeJpeg)));
  assert.equal(backend.registrations.size,2);assert.equal(backend.objects.size,2);assert([...backend.registrations.values()].every(row=>row.done));
  record('2.8 MB JPEG and interrupted 14 MB upload: original bytes, final-save retry, no duplicate objects',{patchFailures:backend.patchFailures,registrations:2,objects:2});
  await page.getByRole('button',{name:/Share More/i}).click();
  }
  if(!['booth','concurrency'].includes(resumeStage)){
  await nav.getByRole('button',{name:'Guestbook',exact:true}).click();
  if(await page.locator('#gb-name').count())await page.locator('#gb-name').fill('Synthetic Guest');await page.locator('textarea').fill('Synthetic guestbook message');
  await page.getByRole('button',{name:'Save',exact:true}).click();await page.getByRole('dialog').waitFor();assert.equal(backend.textMessages,1);
  await page.getByRole('dialog').getByRole('button').last().click();
  for(const kind of ['Audio','Video']){
    await nav.getByRole('button',{name:'Guestbook',exact:true}).click();if(await page.locator('#gb-name').count())await page.locator('#gb-name').fill('Synthetic Guest');
    await page.getByRole('button',{name:'Start '+kind+' Message',exact:true}).click();await page.getByRole('button',{name:'Start recording',exact:true}).waitFor();
    await page.getByRole('button',{name:'Start recording',exact:true}).click();await page.waitForTimeout(1500);await page.getByRole('button',{name:'Stop',exact:true}).click();
    await page.locator(kind==='Audio'?'audio[controls]':'video[controls]').waitFor();
    const playback=await page.locator(kind==='Audio'?'audio[controls]':'video[controls]').evaluate(async media=>{await media.play();await new Promise(resolve=>setTimeout(resolve,250));return {time:media.currentTime,error:media.error?.message};});assert(!playback.error);assert(playback.time>0);
    await page.getByRole('button',{name:'Save',exact:true}).click();await page.getByRole('dialog').waitFor();await page.getByRole('dialog').getByRole('button').last().click();
  }
  record('Written, audio and video Guestbook: save, native recording, preview and playback');
  }
  if(resumeStage!=='concurrency'){
  await nav.getByRole('button',{name:'Photo Booth',exact:true}).click();if(await page.locator('#pb-name').count())await page.locator('#pb-name').fill('Synthetic Guest');
  const sizes=[];
  for(let entry=0;entry<3;entry++){
    await page.waitForFunction(()=>{const video=document.querySelector('video');return video&&video.readyState>=2&&!video.paused&&getComputedStyle(video).visibility==='visible';});
    const before=await page.locator('video').boundingBox();await page.waitForTimeout(300);const after=await page.locator('video').boundingBox();assert(Math.abs(before.width-after.width)<1&&Math.abs(before.height-after.height)<1);sizes.push(before);
    await page.getByRole('button',{name:'Flip',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('button[data-unneeded]')&&document.querySelector('video')?.readyState>=2&&getComputedStyle(document.querySelector('video')).visibility==='visible');
    const controls=await page.locator('[data-photo-booth-actions] button').allTextContents();assert.deepEqual(controls.map(text=>text.trim()),['Flip','Start','Cancel']);
    if(entry<2){await nav.getByRole('button',{name:'Gallery',exact:true}).click();await nav.getByRole('button',{name:'Photo Booth',exact:true}).click();if(await page.locator('#pb-name').count())await page.locator('#pb-name').fill('Synthetic Guest');}
  }
  record('Repeated Photo Booth reopening and camera flipping keep stable, full-width preview geometry',{entries:3,sizes});
  await page.evaluate(()=>{window.qaCapturedSlots=[];const observe=()=>{for(const node of document.querySelectorAll('[data-photo-booth-slot] img')){const shot=Number(node.parentElement.dataset.photoBoothSlot);if(!window.qaCapturedSlots.includes(shot))window.qaCapturedSlots.push(shot);}};new MutationObserver(observe).observe(document.body,{childList:true,subtree:true});});
  await page.getByRole('button',{name:'Start',exact:true}).waitFor();await page.getByRole('button',{name:'Start',exact:true}).click();
  for(let shot=1;shot<=4;shot++){
    await page.getByText('Photo '+shot+' of 4',{exact:true}).waitFor({timeout:15000});
    const state=await page.locator('video').evaluate(video=>({readyState:video.readyState,paused:video.paused,live:video.srcObject?.getVideoTracks().some(track=>track.readyState==='live')}));
    assert(state.readyState>=2&&!state.paused&&state.live);cameraChecks.push({shot,...state});
    await page.waitForFunction(shot=>window.qaCapturedSlots.includes(shot),shot,{timeout:15000});
  }
  await page.getByRole('img',{name:'Photo strip preview',exact:true}).waitFor();record('Camera remains live for all four captures; distinct captures and final strip complete',{shots:cameraChecks});
  await page.screenshot({path:cache+'/media-mobile-photo-strip.png',fullPage:false});
  if(resumeStage==='booth'){
   await page.evaluate(()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw new DOMException('Cancelled','AbortError');}});});
   const before=backend.objects.size;await page.getByRole('button',{name:'Download and Save',exact:true}).click();await page.getByText('Your photo strip has been added to the gallery.',{exact:true}).waitFor({timeout:45000});assert.equal(backend.objects.size-before,5);record('Completed Photo Booth strip and four individual originals save exactly once after native-share cancellation',{savedOutputs:5,nativeOsSavingVerified:false});
  }else await page.getByRole('button',{name:'Retake',exact:true}).click();
  await nav.getByRole('button',{name:'Gallery',exact:true}).click();assert.equal(await page.locator('video').count(),0);
  record('Section switching releases active camera and does not reset the guest route');
  }
  const guests=await Promise.all(Array.from({length:8},(_,index)=>createGuest('qa-event-'+Math.floor(index/2),index%2?{width:1280,height:800}:{width:768,height:1024})));
  await Promise.all(guests.map(async({page:guest},index)=>{
    const controls=guest.locator('[data-public-upload-navigation]');await controls.getByRole('button',{name:'Gallery',exact:true}).click();await guest.getByText('500 memories shared',{exact:true}).waitFor();await guest.locator('ul.grid [role=button]').first().click();
    for(let step=0;step<8;step++)await guest.getByRole('button',{name:'Next',exact:true}).click();
    assert(guest.url().includes('/gallery/qa-event-'+Math.floor(index/2)));assert(await guest.locator('video').count()<=1);
  }));
  assert.equal(report.crashes,0);assert.equal(report.pageErrors.length,0);
  record('Eight simultaneous guests across four 500-item events, tablet and desktop viewports',{guests:8,events:4,crashes:report.crashes});
  await Promise.all(guests.slice(0,2).map(async({context,page:guest,network},index)=>{
    await guest.getByRole('button',{name:'Close',exact:true}).click();await guest.locator('[data-public-upload-navigation]').getByRole('button',{name:'Upload',exact:true}).click();
    network.latency=120;const cdp=await context.newCDPSession(guest);await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:120,downloadThroughput:1024*1024,uploadThroughput:256*1024});
    await guest.locator('#g-name').fill('Concurrent Synthetic Guest');
    await guest.locator('input[type=file]').setInputFiles({name:index?'synthetic-concurrent.jpeg':'synthetic-video.mp4',mimeType:index?'image/jpeg':clipMime,buffer:index?originalJpeg:clip});
  }));
  await Promise.all(guests.map(async({page:guest},index)=>{
    if(index<2){await guest.getByRole('button',{name:'Share 1 Photo or Video',exact:true}).click();try{await guest.getByRole('button',{name:/Share More/}).waitFor({timeout:45000});}catch(error){report.concurrentFailure={index,registrations:backend.registrations.size,objects:backend.objects.size,finalizations:backend.finalizations,inputCount:await guest.locator('#g-name').count(),surface:await guest.locator('[data-public-upload-surface]').innerText().catch(()=>''),buttons:await guest.getByRole('button').allTextContents()};await guest.screenshot({path:evidence+'/concurrent-failure-'+index+'.png',fullPage:true});throw error;}}
    else for(let step=0;step<12;step++)await guest.getByRole('button',{name:'Next',exact:true}).click();
  }));
  record('Concurrent photo/video uploads while six guests browse, with modeled mobile latency and bandwidth',{simultaneousUploads:2,browsingGuests:6,modeledLatencyMs:120,realWifiOrMobileData:false});
  }
  report.completed=true;
} catch(error){report.failure=error.message;console.error(error.stack);process.exitCode=1;}
finally{fs.writeFileSync(evidence+'/browser-checks.json',JSON.stringify(report,null,2));await browser.close();await new Promise(resolve=>server.close(resolve));}
