// Approved private gallery access; no customer names, access links, screenshots or media are saved.
import fs from 'node:fs';import assert from 'node:assert/strict';
import {chromium} from 'file:///E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/seating-browser-tools/node_modules/playwright/index.mjs';
const target=process.argv[2],label=process.argv[3]||'candidate';const base=new URL(target||'https://invalid.example');if(base.protocol!=='https:'||base.username||base.password||base.pathname!=='/'||!(base.hostname==='weddingwaitress.com.au'||/^[a-f0-9]{24}--weddingwaitress\.netlify\.app$/.test(base.hostname)))throw Error('Owned release URL required');
const cache='E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache',evidence='E:/ChatGPT/wedding-waitress/media-save-layout-20261202';const links=JSON.parse(fs.readFileSync(cache+'/media-mobile-gallery-links.private.json','utf8'));
const report={physicalDevices:false,syntheticBackend:false,customerOriginalsModified:false,galleries:[],crashes:0,pageErrors:0};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required','--disk-cache-dir='+cache+'/media-mobile-live-cache']});let first;let stage='gallery navigation';
try{for(let index=0;index<links.length;index++){
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const page=await context.newPage();page.on('crash',()=>report.crashes++);page.on('pageerror',()=>report.pageErrors++);
 await page.goto(target+'/gallery/'+encodeURIComponent(links[index].token)+'?tab=gallery');await page.locator('ul.grid').waitFor();await page.evaluate(()=>{window.qaPhotoShare=null;Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{const f=data.files[0],img=new Image(),u=URL.createObjectURL(f);img.src=u;await img.decode();URL.revokeObjectURL(u);window.qaPhotoShare={size:f.size,type:f.type,width:img.naturalWidth,height:img.naturalHeight};throw new DOMException('Cancelled','AbortError');}});});
 const photos=page.locator('ul.grid [role=button]').filter({hasNot:page.locator('svg.lucide-play')});let photoChecked=false;
 for(let n=0;n<Math.min(await photos.count(),12);n++){await photos.nth(n).click();const img=page.getByRole('dialog').locator('img[data-gallery-original-photo]');if(await img.count()){await img.evaluate(i=>i.decode());await page.waitForTimeout(750);const before=await img.getAttribute('src');await page.getByRole('button',{name:'Download',exact:true}).click();await page.waitForFunction(()=>window.qaPhotoShare!==null,null,{timeout:20000});assert.equal(await page.getByRole('dialog').count(),1);assert.equal(await img.getAttribute('src'),before);photoChecked=true;break;}await page.getByRole('button',{name:'Close',exact:true}).click();}
 assert(photoChecked);report.originalPhotoShares??=[];report.originalPhotoShares.push({galleryIndex:index,...await page.evaluate(()=>window.qaPhotoShare),nativeOsSavingVerified:false});await page.getByRole('button',{name:'Close',exact:true}).click();
 const videos=page.locator('ul.grid [role=button]').filter({has:page.locator('svg.lucide-play')});
 stage='video thumbnail';let found=false;
 for(let candidate=0;candidate<Math.min(await videos.count(),10);candidate++){
 const tile=videos.nth(candidate);await tile.scrollIntoViewIfNeeded();await page.waitForTimeout(150);if(!await tile.locator('img').count())continue;await tile.locator('img').evaluate(img=>img.decode());await tile.click();if(await page.locator('video').count()){found=true;break;}await page.getByRole('button',{name:'Close',exact:true}).click();
 }
 assert(found);stage='prepared video playback';await page.waitForFunction(()=>{const v=document.querySelector('video');return v&&v.videoWidth>0&&v.readyState>=2;},null,{timeout:45000});
 const media=await page.locator('video').evaluate(async v=>{v.muted=true;v.loop=true;await v.play();await new Promise(resolve=>setTimeout(resolve,600));return {prepared:new URL(v.currentSrc).hostname.endsWith('.cloudflarestream.com'),width:v.videoWidth,height:v.videoHeight,seconds:v.currentTime,error:v.error?.code||0};});assert(media.prepared&&media.width>0&&media.seconds>0&&!media.error);
 report.galleries.push({index,thumbnailDecoded:true,preparedPlayback:true,routeRetained:new URL(page.url()).pathname.startsWith('/gallery/'),media});
 if(!first)first={page,context};else await context.close();
 }
 if(label==='candidate'){
 stage='natural secure-link renewal';const page=first.page;
 const initial=await page.locator('video').evaluate(v=>{window.qaOriginalVideo=v;window.qaLastTime=v.currentTime;window.qaExpectedTime=v.currentTime;window.qaRenewed=false;window.qaOriginalFallbacks=0;const initialSrc=v.src;
 v.addEventListener('timeupdate',()=>{if(v.readyState>=2)window.qaLastTime=v.currentTime;});v.addEventListener('loadstart',()=>{window.qaExpectedTime=window.qaLastTime;if(!new URL(v.src).hostname.endsWith('.cloudflarestream.com'))window.qaOriginalFallbacks++;});
 v.addEventListener('loadedmetadata',()=>{setTimeout(()=>{if(v.src!==initialSrc){window.qaRenewed=true;window.qaRenewalTime=v.currentTime;window.qaExpectedAtRenewal=window.qaExpectedTime;}},100);});
 const token=new URL(v.src).pathname.split('/')[1],payload=JSON.parse(atob(token.split('.')[1].replaceAll('-','+').replaceAll('_','/')));return {expiresInSeconds:Math.max(0,Math.floor(payload.exp-Date.now()/1000))};});
 fs.writeFileSync(evidence+'/'+label+'-real-session.json',JSON.stringify({...report,renewalWaiting:true,initial},null,2));
 await page.waitForFunction(()=>window.qaRenewed===true,null,{timeout:660000});await page.waitForTimeout(800);
 const renewal=await page.locator('video').evaluate(v=>({sameNode:v===window.qaOriginalVideo,playing:!v.paused,seconds:window.qaRenewalTime,expected:window.qaExpectedAtRenewal,duration:v.duration,originalFallbacks:window.qaOriginalFallbacks,videoElements:document.querySelectorAll('video').length}));
 const difference=Math.abs(renewal.seconds-renewal.expected);assert(renewal.sameNode&&renewal.playing&&!renewal.originalFallbacks&&renewal.videoElements===1);assert(Math.min(difference,Math.abs(renewal.duration-difference))<1.5);report.naturalRenewal={passed:true,...renewal};
 }
 assert.equal(report.crashes,0);assert.equal(report.pageErrors,0);report.passed=true;
}catch{report.passed=false;report.failedStage=stage;process.exitCode=1;}
finally{await browser.close();fs.writeFileSync(evidence+'/'+label+'-real-session.json',JSON.stringify(report,null,2));console.log(JSON.stringify({passed:report.passed,galleries:report.galleries.length,failedStage:report.failedStage,naturalRenewal:report.naturalRenewal?.passed}));}
