// Owner-approved, read-only checks against real private viewing copies. No screenshots or access links are saved.
import fs from 'node:fs';import assert from 'node:assert/strict';import {loadEnv} from 'vite';
import {chromium} from 'file:///E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/seating-browser-tools/node_modules/playwright/index.mjs';
const cache='E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache',evidence='E:/ChatGPT/wedding-waitress/media-mobile-20261202',env=loadEnv('production','E:/Website Projects/wedding-waitress','VITE_');
if(env.VITE_SUPABASE_URL!=='https://xytxkidpourwdbzzwcdp.supabase.co')throw Error('Unexpected private media project');

const links=JSON.parse(fs.readFileSync(cache+'/media-mobile-gallery-links.private.json','utf8')),items=new Map();
for(const link of links){const response=await fetch(env.VITE_SUPABASE_URL+'/functions/v1/gallery-live-feed',{method:'POST',headers:{apikey:env.VITE_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({token:link.token}),signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('FEED_HTTP_'+response.status);for(const item of (await response.json()).items||[])if(item.kind==='video'&&item.source_category!=='video_wishes')items.set(item.id,item);}
const report={physicalDevices:false,realPrivateMedia:true,customerOriginalsModified:false,results:[],pageErrors:[],crashes:0};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required','--disk-cache-dir='+cache+'/media-mobile-live-cache']});
try{const page=await browser.newPage();page.on('pageerror',error=>report.pageErrors.push(error.message));page.on('crash',()=>report.crashes++);await page.goto('about:blank');
for(const item of items.values()){
 const result={index:report.results.length,originalType:item.mime_type,poster:false,playback:false};
 try{
  assert(item.thumbnail_url&&item.playback_url,'VIEWING_COPY_NOT_READY');
  const response=await fetch(item.thumbnail_url,{signal:AbortSignal.timeout(20000)});result.posterHttp=response.status;
  if(response.ok){assert(response.headers.get('content-type')?.startsWith('image/'));const bytes=await response.arrayBuffer();assert(bytes.byteLength<512*1024);result.posterBytes=bytes.byteLength;result.poster=true;}else await response.body?.cancel();
  const media=await page.evaluate(async({videoUrl,posterUrl})=>{const image=new Image();image.src=posterUrl;await image.decode();const video=document.createElement('video');video.muted=true;video.playsInline=true;video.preload='metadata';document.body.append(video);video.src=videoUrl;
   try{await Promise.race([new Promise((resolve,reject)=>{video.onloadedmetadata=resolve;video.onerror=()=>reject(Error('MEDIA_ERROR_'+video.error?.code));}),new Promise((_,reject)=>setTimeout(()=>reject(Error('METADATA_TIMEOUT')),30000))]);await video.play();await new Promise(resolve=>setTimeout(resolve,600));return {posterWidth:image.naturalWidth,videoWidth:video.videoWidth,videoHeight:video.videoHeight,seconds:video.currentTime,error:video.error?.code||0};}
   finally{video.pause();video.removeAttribute('src');video.load();video.remove();image.src='';}
  },{videoUrl:item.playback_url,posterUrl:item.thumbnail_url});
  assert(media.posterWidth>0&&media.videoWidth>0&&media.videoHeight>0&&media.seconds>0&&!media.error);result.playback=true;result.decoded=media;
 }catch(error){result.failure=String(error.message).replace(/https?:\/\/[^\s]+/g,'[private media URL]');}
 report.results.push(result);fs.writeFileSync(evidence+'/live-video-checks.json',JSON.stringify(report,null,2));console.log(JSON.stringify({checked:report.results.length,poster:result.poster,playback:result.playback,posterHttp:result.posterHttp,failure:result.failure}));
}
report.passed=report.results.length>0&&report.results.every(item=>item.poster&&item.playback)&&!report.pageErrors.length&&!report.crashes;
}finally{await browser.close();fs.writeFileSync(evidence+'/live-video-checks.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify({passed:report.passed,videos:report.results.length,failures:report.results.filter(item=>!item.playback||!item.poster).length}));if(!report.passed)process.exitCode=1;
