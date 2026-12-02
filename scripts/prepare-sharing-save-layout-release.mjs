// Preserve the current public/SEO files and old hashed assets for open guest tabs.
// Only replace the app entry references with the scoped, tested release build.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const evidence='E:/ChatGPT/wedding-waitress/media-save-layout-20261202';
const built=path.resolve('E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/media-save-layout-20261202/dist-verified');
const output=path.resolve('E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/media-save-layout-20261202/'+(process.env.PUBLISH_SUBDIR||'publish'));
const previous='6b0fedebd9b8f517143de50c';
const siteId='61e19ca1-620a-4431-9b50-39d90a8c94b6';
if(fs.existsSync(output))throw Error('Publish directory already exists; refusing to replace an artifact');
const config=JSON.parse(fs.readFileSync(path.join(process.env.APPDATA,'netlify/Config/config.json'),'utf8'));
const headers={Authorization:'Bearer '+config.users[config.userId].auth.token};
const get=async endpoint=>{const response=await fetch('https://api.netlify.com/api/v1/'+endpoint,{headers});if(!response.ok)throw Error('Netlify read HTTP '+response.status);return response.json();};
const site=await get('sites/'+siteId);
if(site.published_deploy.id!==previous)throw Error('Production changed since baseline verification');
const files=await get('deploys/'+previous+'/files');
fs.writeFileSync(evidence+'/pre-publication-files.json',JSON.stringify(files,null,2));
fs.writeFileSync(evidence+'/pre-publication-rollback.json',JSON.stringify({previousDeploy:previous,sourceCommit:'3fbeb5c7faebd0368774bb770a958a5167949ba4',productionLocked:site.published_deploy.locked,gitContinuousDeployment:!!site.build_settings?.repo_url,method:'Revert the scoped source changes and redeploy the retained baseline; no media deletion or storage transformation is involved.',databaseRollback:'Restore retained edge-function versions if needed; keep private processor state until viewing copies can be cleaned up. Original media and limits require no rollback.'},null,2));
const digest=bytes=>crypto.createHash('sha1').update(bytes).digest('hex');
const safeTarget=relative=>{const target=path.resolve(output,relative);if(!target.startsWith(output+path.sep))throw Error('Unsafe artifact path');fs.mkdirSync(path.dirname(target),{recursive:true});return target;};
const put=(relative,source)=>{const target=safeTarget(relative);if(fs.existsSync(target))return;fs.linkSync(source,target);};
const stamp=fs.statSync(path.join(built,'index.html')).mtimeMs;
let newAssets=0;
function collect(folder){for(const entry of fs.readdirSync(folder,{withFileTypes:true})){const source=path.join(folder,entry.name);if(entry.isDirectory())collect(source);else if(fs.statSync(source).mtimeMs>=stamp-60000){put(path.relative(built,source),source);newAssets++;}}}
collect(path.join(built,'assets'));
// Netlify consumes these files, so they do not appear in the published file API.
for(const control of ['_headers','_redirects']){
  const source=path.resolve('public',control);
  if(!fs.existsSync(source))throw Error('Missing existing routing control '+control);
  fs.copyFileSync(source,safeTarget(control));
}
const newHtml=fs.readFileSync(path.join(built,'index.html'),'utf8');
const scriptTag=newHtml.match(/<script\b[^>]*type="module"[^>]*>[\s\S]*?<\/script>/)?.[0];
const newEntry=scriptTag?.match(/src="([^"]+)"/)?.[1];
const styles=[...newHtml.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)].map(match=>match[0]);
const preloads=[...newHtml.matchAll(/<link\b[^>]*rel="modulepreload"[^>]*>/g)].map(match=>match[0]);
if(!scriptTag||!newEntry||!styles.length)throw Error('Unexpected built entry structure');
let next=0,preserved=0,downloaded=0,htmlFiles=0;
await Promise.all(Array.from({length:8},async()=>{
  while(next<files.length){const item=files[next++],relative=item.path.replace(/^\//,'');
    if(relative==='netlify.toml'||relative.startsWith('.netlify/'))continue;
    const target=safeTarget(relative);
    if(fs.existsSync(target)){
      if(digest(fs.readFileSync(target))!==item.sha)throw Error('Baseline asset conflicts with generated file '+relative);
      preserved++;continue;
    }
    let source;
    for(const root of [built,path.resolve('public')]){
      const candidate=path.resolve(root,relative);
      if(candidate.startsWith(root+path.sep)&&fs.existsSync(candidate)&&fs.statSync(candidate).isFile()&&digest(fs.readFileSync(candidate))===item.sha){source=candidate;break;}
    }
    if(!relative.endsWith('.html')&&source){put(relative,source);preserved++;continue;}
    const response=await fetch('https://'+previous+'--weddingwaitress.netlify.app/'+relative);
    if(!response.ok)throw Error('Baseline file HTTP '+response.status+' '+relative);
    const bytes=Buffer.from(await response.arrayBuffer());if(digest(bytes)!==item.sha)throw Error('Baseline digest mismatch '+relative);
    downloaded++;
    if(relative.endsWith('.html')){
      const original=bytes.toString('utf8');let html=original;
      if(/<script\b[^>]*type="module"[^>]*src="\/?assets\//.test(html)){
        html=html.replace(/<script\b[^>]*type="module"[^>]*>[\s\S]*?<\/script>/g,tag=>/src="\/?assets\//.test(tag)?scriptTag:tag);
        html=html.replace(/<link\b[^>]*rel="(?:stylesheet|modulepreload)"[^>]*>/g,tag=>/href="\/?assets\//.test(tag)?'':tag);
        html=html.replace('</head>',styles.concat(preloads).join('\n')+'\n</head>');htmlFiles++;
      }
      fs.writeFileSync(target,html);
    }else fs.writeFileSync(target,bytes);
  }
}));
// Reuse the already verified SEO export manifest; do not rerender unrelated pages.
const seoManifest=path.join(output,'public-seo-pages.json');
if(fs.existsSync(seoManifest)){
  const pages=JSON.parse(fs.readFileSync(seoManifest,'utf8'));
  const original=fs.readFileSync(path.resolve('public/_redirects'),'utf8').replace(/^\/\*\s+\/index\.html\s+200\s*$/gm,'').trim();
  const routes=pages.filter(page=>page.pathname!=='/').map(page=>page.pathname+' /'+page.file+' 200');
  fs.writeFileSync(path.join(output,'_redirects'),[original,...routes,'/not-found /404.html 404','/blog/* /404.html 404','/* /app-shell.html 200',''].join('\n'));
}
if(!fs.existsSync(path.join(output,'index.html')))throw Error('No preserved site entry');
const references=[];
function verify(folder){for(const entry of fs.readdirSync(folder,{withFileTypes:true})){const file=path.join(folder,entry.name);if(entry.isDirectory()){verify(file);continue;}const relative=path.relative(output,file).replaceAll('\\','/');
  if(!/\.(?:js|css|html)$/.test(file))continue;
  const text=fs.readFileSync(file,'utf8');
  for(const match of text.matchAll(/["']((?:\.\.?\/|\/?assets\/)[^"'\s]+\.(?:js|css)(?:\?[^"']*)?)["']/g)){
    const reference=match[1].startsWith('assets/')?'/'+match[1]:match[1];
    const location=new URL(reference,'https://fixture.invalid/'+relative).pathname;const target=path.resolve(output,'.'+location);
    if(!fs.existsSync(target))references.push({source:relative,missing:location});
  }
}}
verify(output);
if(references.length)throw Error('Missing release imports '+JSON.stringify(references.slice(0,5)));
const summary={previousDeploy:previous,newEntry,newAssets,preservedBaselineFiles:preserved,downloadedBaselineFiles:downloaded,preservedSeoHtmlWithEntryRefsUpdated:htmlFiles,missingImports:references.length,oldHashedAssetsRetained:true,unrelatedPublicCopyAndDesignChanged:false,output};
fs.writeFileSync(evidence+'/publication-package.json',JSON.stringify(summary,null,2));
console.log(JSON.stringify(summary));
