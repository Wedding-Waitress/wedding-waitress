import fs from 'node:fs';import {loadEnv} from 'vite';import {spawnSync} from 'node:child_process';
const cache='E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache';
const env={...process.env,...loadEnv('production','E:/Website Projects/wedding-waitress','VITE_'),TEMP:cache,TMP:cache,npm_config_cache:cache+'/npm'};
const out=fs.openSync('E:/ChatGPT/wedding-waitress/media-save-layout-20261202/build.log','w');
try{for(const args of [['scripts/check-browser-environment.mjs'],['scripts/check-data-api-permissions.mjs'],['node_modules/vite/bin/vite.js','build','--outDir',cache+'/media-save-layout-20261202/dist-verified']]){const result=spawnSync(process.execPath,args,{env,stdio:['ignore',out,out],windowsHide:true});if(result.error)throw result.error;if(result.status)throw Error('Release build check failed: '+args[0]);}}finally{fs.closeSync(out);}
console.log('Configured production build passed');
