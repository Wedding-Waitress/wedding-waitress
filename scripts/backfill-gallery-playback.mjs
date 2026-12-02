// Explicit owner authorization: private use of gallery links and private video processing.
// Only aggregate results are written. Never log tokens, media names or signed URLs.
import fs from 'node:fs';import {loadEnv} from 'vite';
const cache='E:/ChatGPT/wedding-waitress/backup-review-20261111/runtime-cache',evidence='E:/ChatGPT/wedding-waitress/media-mobile-20261202';
const env=loadEnv('production','E:/Website Projects/wedding-waitress','VITE_');
if(env.VITE_SUPABASE_URL!=='https://xytxkidpourwdbzzwcdp.supabase.co')throw Error('Unexpected private media project');

const links=JSON.parse(fs.readFileSync(cache+'/media-mobile-gallery-links.private.json','utf8'));
const report={physicalDevices:false,existingOriginalsModified:false,rounds:[],errors:[]};
async function read(token){const response=await fetch(env.VITE_SUPABASE_URL+'/functions/v1/gallery-live-feed',{method:'POST',headers:{apikey:env.VITE_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({token}),signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('FEED_HTTP_'+response.status);return response.json();}
const rounds=Number(process.env.BACKFILL_ROUNDS||40);
for(let round=0;round<rounds;round++){
 const counters={round,eligible:0,ready:0,processing:0,pending:0,error:0};
 for(const link of links){try{const feed=await read(link.token);for(const item of feed.items||[])if(item.kind==='video'&&item.source_category!=='video_wishes'){counters.eligible++;if(item.playback_url&&item.thumbnail_url)counters.ready++;else if(item.playback_status==='error')counters.error++;else if(item.playback_status==='processing')counters.processing++;else counters.pending++;}}catch(error){report.errors.push(error.message);}}
 report.rounds.push(counters);report.latest=counters;report.passed=counters.eligible>0&&counters.eligible===counters.ready&&!report.errors.length;
 fs.writeFileSync(evidence+'/video-backfill.json',JSON.stringify(report,null,2));console.log(JSON.stringify(counters));if(report.passed)break;
 if(round<rounds-1)await new Promise(resolve=>setTimeout(resolve,5000));
}
