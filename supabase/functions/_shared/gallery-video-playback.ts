import {signGalleryVideoAccess} from './gallery-video-signing.ts';
// Owner-approved private Cloudflare viewing copies. Call only after feed authorization.
const TTL = 600;
export function streamHost(url: string, uid: string): string {
 const parsed = new URL(url);
 if (parsed.protocol !== 'https:' || !(parsed.hostname.endsWith('.cloudflarestream.com') || parsed.hostname === 'videodelivery.net') || !parsed.pathname.startsWith('/' + uid + '/')) throw Error('INVALID_PROCESSOR_URL');
 return parsed.origin;
}
export function playbackLinks(job: any, now = Date.now()) {
 if (job?.status !== 'ready' || !job.stream_host || !job.signed_access || !(Date.parse(job.access_expires_at) > now)) return {};
 const base = streamHost(job.stream_host + '/' + job.processor_id + '/downloads/default.mp4',job.processor_id) + '/' + encodeURIComponent(job.signed_access);
 return {playback_url:base+'/downloads/default.mp4',thumbnail_url:base+'/thumbnails/thumbnail.jpg?time=1s&width=320&height=320&fit=crop'};
}
async function cf(path: string, method = 'GET', body?: unknown) {
 const account=Deno.env.get('CLOUDFLARE_ACCOUNT_ID'),token=Deno.env.get('CLOUDFLARE_STREAM_API_TOKEN');
 if(!account||!token)throw Error('PROCESSOR_UNAVAILABLE');
 const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/stream'+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(10000)});
 if(method==='DELETE'&&(response.status===204||response.status===404))return null;
 const data=await response.json();if(!response.ok||!data.success)throw Error('PROCESSOR_HTTP_'+response.status);return data.result;
}
export function pendingPlaybackItems(items:any[],jobs:any[],now=Date.now()) {
 const byId=new Map(jobs.map(job=>[job.item_id,job]));
 return items.filter(item=>item.kind==='video'&&item.source_category!=='video_wishes').filter(item=>{
  const job=byId.get(item.id);
  return !job||(job.status!=='ready'&&!playbackLinks(job,now).playback_url&&!(Date.parse(job.lease_until)>now)&&!(Date.parse(job.next_attempt_at)>now)&&job.attempts<3);
 }).slice(0,2);
}
export async function refreshPlaybackJobs(db:any,items:any[],jobs:any[]) {
 await cleanupPlaybackJobs(db);
 await ensurePlaybackAccess(db,items,jobs);
 for(const item of pendingPlaybackItems(items,jobs))try{await refreshOne(db,item);}catch{console.warn('Gallery viewing copy refresh unavailable');}
}
export async function ensurePlaybackAccess(db:any,items:any[],jobs:any[]) {
 // Renew every due viewing link in bounded batches before expiry; no processor API request per token.
 const allowed=new Set(items.map(item=>item.id));
 const due=jobs.filter(job=>allowed.has(job.item_id)&&job.status==='ready'&&!(Date.parse(job.access_expires_at)>Date.now()+120000));
 for(let offset=0;offset<due.length;offset+=8)await Promise.all(due.slice(offset,offset+8).map(async job=>{
  try{const token=await signGalleryVideoAccess(db,job.processor_id,cf);const previousExpiry=job.access_expires_at;const fresh={signed_access:token,access_expires_at:new Date(Date.now()+TTL*1000).toISOString(),updated_at:new Date().toISOString()};Object.assign(job,fresh);const result=await db.from('gallery_video_playback').update(fresh).eq('item_id',job.item_id).eq('access_expires_at',previousExpiry);if(result.error)console.warn('Gallery viewing link cache persistence pending');}catch{console.warn('Gallery viewing link renewal pending');}
 }));
}
async function refreshOne(db:any,item:any) {
 const {error:insertError}=await db.from('gallery_video_playback').upsert({item_id:item.id},{onConflict:'item_id',ignoreDuplicates:true});if(insertError)throw Error('JOB_UNAVAILABLE');
 const now=new Date();
 const {data:claimed,error:claimError}=await db.from('gallery_video_playback').update({lease_until:new Date(Date.now()+90000).toISOString(),updated_at:now.toISOString()}).eq('item_id',item.id).or('lease_until.is.null,lease_until.lt.'+now.toISOString()).select('*').maybeSingle();
 if(claimError||!claimed)return;
 let processorId=claimed.processor_id;
 try {
  if(!processorId) {
   const {data:sign,error:signError}=await db.storage.from('event-media').createSignedUrl(item.storage_path,3600);if(signError||!sign)throw Error('ORIGINAL_UNAVAILABLE');
   const video=await cf('/copy','POST',{url:sign.signedUrl,requireSignedURLs:true,meta:{name:'gallery-playback-'+item.id}});processorId=video.uid;
   if(video.requireSignedURLs!==true){await cf('/'+processorId,'DELETE');throw Error('PROCESSOR_PRIVACY');}
   const {data:saved,error}=await db.from('gallery_video_playback').update({processor_id:processorId,status:'processing'}).eq('item_id',item.id).select('id').maybeSingle();
   if(error||!saved){
    const check=await db.from('gallery_video_playback').select('processor_id').eq('item_id',item.id).maybeSingle();
    if(check.error)throw Error('JOB_UNAVAILABLE');
    if(check.data?.processor_id!==processorId){await cf('/'+processorId,'DELETE');throw Error('JOB_UNAVAILABLE');}
   }
  }
  const video=await cf('/'+processorId);if(video.requireSignedURLs!==true)throw Error('PROCESSOR_PRIVACY');
  if(video.status?.state==='error')throw Error('VIDEO_PROCESSING_FAILED');
  if(!video.readyToStream){await finish(db,item.id,{status:'processing',next_attempt_at:new Date(Date.now()+15000).toISOString()});return;}
  // POST is idempotent: it enables a native-compatible H.264 MP4 derivative once.
  const downloads=await cf('/'+processorId+'/downloads','POST');const mp4=downloads.default;
  if(mp4?.status!=='ready'){await finish(db,item.id,{status:'processing',next_attempt_at:new Date(Date.now()+15000).toISOString()});return;}
  const host=streamHost(mp4.url,processorId);
  const token=await signGalleryVideoAccess(db,processorId,cf);
  await finish(db,item.id,{status:'ready',stream_host:host,signed_access:token,access_expires_at:new Date(Date.now()+TTL*1000).toISOString(),attempts:0,last_error:null,next_attempt_at:null});
 } catch(error) {
  await finish(db,item.id,{status:'error',attempts:claimed.attempts+1,last_error:error instanceof Error&&/^[A-Z_]+(?:_\d+)?$/.test(error.message)?error.message:'PROCESSOR_UNAVAILABLE',next_attempt_at:new Date(Date.now()+60000).toISOString()});
 }
}
async function finish(db:any,id:string,fields:Record<string,unknown>) {
 const {error}=await db.from('gallery_video_playback').update({...fields,lease_until:null,updated_at:new Date().toISOString()}).eq('item_id',id);if(error)throw Error('JOB_UNAVAILABLE');
}

// Foreign-key SET NULL preserves the private processor id until remote deletion succeeds.
// Only derived copies of already-deleted originals are eligible; never caller-supplied ids.
export async function cleanupPlaybackJobs(db:any) {
 const {data:jobs,error}=await db.from('gallery_video_playback').select('id,processor_id').is('item_id',null).limit(3);
 if(error)return;
 for(const job of jobs||[])try{
  if(job.processor_id)await cf('/'+job.processor_id,'DELETE');
  await db.from('gallery_video_playback').delete().eq('id',job.id).is('item_id',null);
 }catch{console.warn('Gallery viewing-copy cleanup pending');}
}
