// Read-only deployment smoke test. All Supabase calls are intercepted fixtures.
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { chromium } from 'file:///E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/seating-browser-tools/node_modules/playwright/index.mjs';
const target=process.argv[2];if(!/^https:\/\//.test(target||''))throw Error('HTTPS deployment URL required');
const label=process.argv[3]||'draft';
const cache='E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache';
const evidence='E:/ChatGPT/wedding-waitress/media-final-20261203';
const packageInfo=JSON.parse(fs.readFileSync(evidence+'/publication-package.json','utf8'));
const report={url:target,kind:label,realDevices:false,widths:[],pageErrors:[],customerDataTouched:false};
const response=await fetch(target+packageInfo.newEntry);assert.equal(response.status,200);
const bytes=Buffer.from(await response.arrayBuffer());const local=fs.readFileSync(packageInfo.output+packageInfo.newEntry);
assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),crypto.createHash('sha256').update(local).digest('hex'));
report.entrySha256Matches=true;
report.entrySha256=crypto.createHash('sha256').update(bytes).digest('hex');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disk-cache-dir='+cache+'/media-mobile-browser-cache']});
try{
  for(const width of [390,768,1280]){
    const context=await browser.newContext({viewport:{width,height:844},hasTouch:width<1000,isMobile:width<600,serviceWorkers:'block'});
    const photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j7WQAAAAASUVORK5CYII=';
    const gallery={gallery_id:'fixture',event_id:'fixture',event_name:'Deployment QA Wedding',event_date:'2026-12-01',is_open:true,password_required:false,max_photos:5000,max_videos:100,max_total_bytes:200*1024**3,max_video_bytes:2*1024**3,max_video_duration_sec:300,max_photo_bytes:25*1024**2,allowed_photo_mimes:['image/jpeg'],allowed_video_mimes:['video/mp4','video/quicktime'],guest_upload_enabled:true,gallery_view_enabled:true,guestbook_text_enabled:true,video_guestbook_enabled:true,photo_booth_enabled:true,show_branding:false,background_style:'cream'};
    await context.route(/https:\/\/[^/]*supabase\.co\//,async route=>{
      const url=new URL(route.request().url());let body;
      if(url.pathname.endsWith('/get_event_media_gallery_public'))body=[gallery];
      else if(url.pathname.endsWith('/get_event_media_gallery_usage_public'))body=[{photos_used:2,videos_used:0,bytes_used:20,max_photos:5000,max_videos:100,max_total_bytes:200*1024**3}];
      else if(url.pathname.endsWith('/gallery-live-feed'))body={ttl:600,items:[0,1].map(index=>({id:'fixture-'+index,kind:'photo',mime_type:'image/png',source_category:'guest_upload',caption:'Fixture memory '+index,signed_url:photo}))};
      else body={user:null};
      await route.fulfill({status:200,headers:{'content-type':'application/json','access-control-allow-origin':'*'},body:JSON.stringify(body)});
    });
    const page=await context.newPage();page.on('pageerror',error=>report.pageErrors.push(error.message));
    const navigation=await page.goto(target+'/gallery/qa-deployment?tab=gallery');assert.equal(navigation.status(),200);
    await page.getByText('2 memories shared',{exact:true}).waitFor();
    await page.locator('ul.grid [role=button]').first().click();const dialog=page.getByRole('dialog');await dialog.waitFor();
    await dialog.locator('img').evaluate(image=>image.decode());
    const bounds=await dialog.boundingBox();assert(Math.abs(bounds.width-width)<2&&Math.abs(bounds.height-844)<2);
    for(const name of ['Previous','Next']){const b=await dialog.getByRole('button',{name,exact:true}).boundingBox();assert.equal(b.width,56);assert.equal(b.height,56);}await dialog.getByRole('button',{name:'Next',exact:true}).click();assert((await dialog.innerText()).includes('2 / 2'));
    await dialog.getByRole('button',{name:'Close',exact:true}).click();
    await page.locator('[data-public-upload-navigation]').getByRole('button',{name:'Guestbook',exact:true}).click();
    assert.equal(new URL(page.url()).searchParams.get('tab'),'guestbook');await page.reload();await page.locator('#gb-name').waitFor();
    assert(await page.locator('#gb-name').isVisible());
    await page.screenshot({path:cache+'/media-'+label+'-'+width+'.png'});
    report.widths.push({width,galleryOpened:true,imageDecoded:true,fullscreenNavigation:true,sectionRetainedAfterReload:true});
    await context.close();
  }
  assert.equal(report.pageErrors.length,0);report.passed=true;
}finally{await browser.close();fs.writeFileSync(evidence+'/'+label+'-smoke.json',JSON.stringify(report,null,2));}
console.log(JSON.stringify(report));
