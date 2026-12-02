import fs from 'node:fs';import path from 'node:path';
const name=process.argv[2];if(!['gallery-live-feed','delete-event-media'].includes(name))throw Error('Unexpected function');
const seen=new Set(),files=[];function collect(file){if(seen.has(file))return;seen.add(file);const content=fs.readFileSync(file,'utf8');files.push({name:file.replace(/^supabase\//,''),content});for(const match of content.matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g))collect(path.posix.normalize(path.posix.join(path.posix.dirname(file),match[1])));}
collect('supabase/functions/'+name+'/index.ts');files.push({name:'functions/deno.json',content:fs.readFileSync('supabase/functions/deno.json','utf8')});
const old=JSON.parse(JSON.parse(fs.readFileSync('E:/ChatGPT/wedding-waitress/media-mobile-20261202/edge-before-'+name+'.json','utf8')).content[0].text);
if(typeof old.verify_jwt!=='boolean')throw Error('Missing retained function authentication metadata');
console.log(JSON.stringify({name,project_id:'xytxkidpourwdbzzwcdp',entrypoint_path:'functions/'+name+'/index.ts',verify_jwt:old.verify_jwt,files}));
