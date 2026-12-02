// Approved release only. Credentials stay in memory; publishing protection is restored.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {spawn} from 'node:child_process';
const mode=process.argv[2];if(!['draft','prod'].includes(mode))throw Error('Choose draft or prod');
const evidence='E:/ChatGPT/wedding-waitress/media-save-layout-20261202';
const cache='E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache';
const siteId='61e19ca1-620a-4431-9b50-39d90a8c94b6',previous='6b0fedebd9b8f517143de50c';
const artifact=JSON.parse(fs.readFileSync(evidence+'/publication-package.json','utf8'));
if(path.resolve(artifact.output)!==path.resolve('E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache/media-save-layout-20261202/publish-v2'))throw Error('Unexpected artifact');
const stored=JSON.parse(fs.readFileSync(path.join(process.env.APPDATA,'netlify/Config/config.json'),'utf8'));
const token=stored.users[stored.userId].auth.token;
async function api(endpoint,method='GET'){
  const response=await fetch('https://api.netlify.com/api/v1/'+endpoint,{method,headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error('Netlify '+method+' HTTP '+response.status);
  return response.status===204?null:response.json();
}
if(mode==='prod'){
  const smoke=JSON.parse(fs.readFileSync(evidence+'/release-candidate-smoke.json','utf8'));
  const database=JSON.parse(fs.readFileSync(evidence+'/storage-verification.json','utf8'));
  const backup=JSON.parse(fs.readFileSync('E:/ChatGPT/wedding-waitress/backup-review-20261111/automatic-backup/STATUS.json','utf8'));
  const digest=crypto.createHash('sha256').update(fs.readFileSync(artifact.output+artifact.newEntry)).digest('hex');
  if(digest!==smoke.entrySha256)throw Error('Artifact changed after deployment verification');
  if(!smoke.passed||!smoke.entrySha256Matches||!database.passed||backup.pendingCheckpoints||backup.lastError||backup.readErrors.length)throw Error('Release gates incomplete');
  const site=await api('sites/'+siteId);if(site.published_deploy.id!==previous)throw Error('Production baseline changed');
  if(site.published_deploy.locked)await api('deploys/'+previous+'/unlock','POST');
}
const env={...process.env,NETLIFY_AUTH_TOKEN:token,APPDATA:cache+'/netlify-appdata',LOCALAPPDATA:cache+'/netlify-local-appdata',XDG_CACHE_HOME:cache+'/netlify-cache',DENO_DIR:cache+'/deno-cache',NODE_COMPILE_CACHE:cache+'/node-compile-cache',TEMP:cache,TMP:cache};
const name=mode==='prod'?'production-deploy':'release-candidate-deploy';
const out=fs.openSync(evidence+'/'+name+'.json','w'),err=fs.openSync(evidence+'/'+name+'.log','w');
let code;
try{
  const args=[cache+'/npm/_npx/35ce3967d3c3b582/node_modules/netlify-cli/bin/run.js','deploy','--site',siteId,'--dir',artifact.output,'--no-build','--json','--message','Approved gallery mobile playback, saving and compact usability fixes'];
  if(mode==='prod')args.push('--prod');
  code=await new Promise((resolve,reject)=>{const child=spawn(process.execPath,args,{env,stdio:['ignore',out,err],windowsHide:true});child.on('exit',resolve);child.on('error',reject);});
}finally{
  fs.closeSync(out);fs.closeSync(err);
  if(mode==='prod'){
    const current=await api('sites/'+siteId);
    await api('deploys/'+current.published_deploy.id+'/lock','POST');
    fs.writeFileSync(evidence+'/production-lock.json',JSON.stringify({deploy:current.published_deploy.id,locked:true,previousDeploy:previous},null,2));
  }
}
console.log(JSON.stringify({mode,exitCode:code,productionLockRestored:mode==='prod'}));
if(code)process.exitCode=code;
