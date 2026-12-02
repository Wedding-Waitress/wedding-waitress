import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const signing=vi.hoisted(()=>({sign:vi.fn()}));
vi.mock('../../supabase/functions/_shared/gallery-video-signing',()=>({signGalleryVideoAccess:signing.sign}));
import {refreshPlaybackJobs,ensurePlaybackAccess,playbackLinks} from '../../supabase/functions/_shared/gallery-video-playback';
let rows:Record<string,any>;let requests:{url:string;method:string;body:any}[];let ready:boolean;let privacy:boolean;let lostWrite:boolean;
function db(){return {storage:{from:()=>({createSignedUrl:async()=>({data:{signedUrl:'https://private.supabase.co/original.mov'}})})},from:(table:string)=>{
 if(table!=='gallery_video_playback')throw Error('Original table must not be written');
 const q:any={action:'read',filters:[] as any[],changes:{},lease:false,
 upsert:async(value:any)=>{rows[value.item_id]||={id:'job-'+value.item_id,item_id:value.item_id,processor_id:null,status:'pending',attempts:0};return {error:null};},
 update(value:any){this.action='update';this.changes=value;return this;},delete(){this.action='delete';return this;},
 eq(k:string,v:any){this.filters.push([k,v]);return this;},is(k:string,v:any){this.filters.push([k,v]);return this;},or(){this.lease=true;return this;},select(){return this;},limit(){return this;},
 exec(single=false){let matches=Object.values(rows).filter(row=>this.filters.every(([k,v]:any)=>row[k]===v));if(this.lease)matches=matches.filter(row=>!(Date.parse(row.lease_until)>Date.now()));if(this.action==='update')matches.forEach(row=>Object.assign(row,this.changes));if(this.action==='update'&&this.changes.processor_id&&lostWrite){lostWrite=false;return {data:null,error:{message:'Response lost'}};}if(this.action==='delete')matches.forEach(row=>delete rows[row.item_id]);return {data:single?(matches[0]?structuredClone(matches[0]):null):structuredClone(matches),error:null};},
 maybeSingle(){return Promise.resolve(this.exec(true));},then(resolve:any,reject:any){return Promise.resolve(this.exec()).then(resolve,reject);}};return q;
}};}
beforeEach(()=>{rows={};requests=[];ready=false;privacy=true;lostWrite=false;signing.sign.mockReset().mockResolvedValue('signed.token.value');vi.stubGlobal('Deno',{env:{get:()=> 'server-secret'}});vi.stubGlobal('fetch',vi.fn(async(url:string,init:any)=>{
 const method=init?.method||'GET';requests.push({url,method,body:init?.body?JSON.parse(init.body):null});let result:any;
 if(url.endsWith('/copy'))result={uid:'private-video',requireSignedURLs:privacy};
 else if(method==='DELETE')return new Response(null,{status:204});
 else if(url.endsWith('/downloads'))result={default:{status:'ready',url:'https://customer-test.cloudflarestream.com/private-video/downloads/default.mp4'}};
 else if(url.endsWith('/token'))result={token:'signed.token.value'};
 else result={readyToStream:ready,requireSignedURLs:privacy};
 return new Response(JSON.stringify({success:true,result}),{headers:{'content-type':'application/json'}});
}));});
afterEach(()=>vi.unstubAllGlobals());
const item={id:'v',kind:'video',storage_path:'private/original.mov'};
it('copies once with signed-access protection, then reuses the ready viewing copy and preserves the original',async()=>{
 const client=db();await refreshPlaybackJobs(client,[item],[]);expect(rows.v.status).toBe('processing');
 expect(requests.find(r=>r.url.endsWith('/copy'))?.body).toMatchObject({requireSignedURLs:true,url:'https://private.supabase.co/original.mov'});
 rows.v.next_attempt_at=null;ready=true;await refreshPlaybackJobs(client,[item],[structuredClone(rows.v)]);expect(rows.v.status).toBe('ready');expect(rows.v.signed_access).toBe('signed.token.value');
 const count=requests.length;await refreshPlaybackJobs(client,[item],[structuredClone(rows.v)]);expect(requests).toHaveLength(count);expect(requests.filter(r=>r.url.endsWith('/copy'))).toHaveLength(1);expect(item.storage_path).toBe('private/original.mov');
});
it('prevents concurrent feed requests from starting duplicate processor copies',async()=>{
 const client=db();await Promise.all([refreshPlaybackJobs(client,[item],[]),refreshPlaybackJobs(client,[item],[])]);expect(requests.filter(r=>r.url.endsWith('/copy'))).toHaveLength(1);
});
it('deletes and rejects a processor copy if private signed access was not enforced',async()=>{
 privacy=false;await refreshPlaybackJobs(db(),[item],[]);expect(rows.v.status).toBe('error');expect(rows.v.last_error).toBe('PROCESSOR_PRIVACY');expect(requests.some(r=>r.method==='DELETE')).toBe(true);expect(rows.v.signed_access).toBeUndefined();
});

it('renews all 100 ready viewing links before expiry without processor API calls or fallback to originals',async()=>{
 const now=Date.now();const items=Array.from({length:100},(_,i)=>({id:String(i),kind:'video'}));
 for(const item of items)rows[item.id]={id:'job-'+item.id,item_id:item.id,processor_id:'private-video',status:'ready',stream_host:'https://customer-test.cloudflarestream.com',signed_access:'old.token',access_expires_at:new Date(now+15000).toISOString(),attempts:0};
 await refreshPlaybackJobs(db(),items,structuredClone(Object.values(rows)));
 expect(requests).toHaveLength(0);expect(signing.sign).toHaveBeenCalledTimes(100);expect(Object.values(rows).every(row=>Date.parse(row.access_expires_at)>now+500000)).toBe(true);
});

it('does not delete or recopy a viewing copy when its processor id was committed but the save response was lost',async()=>{
 lostWrite=true;ready=true;await refreshPlaybackJobs(db(),[item],[]);expect(rows.v.status).toBe('ready');expect(rows.v.processor_id).toBe('private-video');expect(requests.filter(r=>r.url.endsWith('/copy'))).toHaveLength(1);expect(requests.some(r=>r.method==='DELETE')).toBe(false);
});

it('returns ready viewing links in the first response after an idle cache has expired',async()=>{
 const job={id:'job-v',item_id:'v',processor_id:'private-video',status:'ready',stream_host:'https://customer-test.cloudflarestream.com',signed_access:'expired.token',access_expires_at:new Date(Date.now()-60000).toISOString(),attempts:0};rows.v=structuredClone(job);const responseJobs=[structuredClone(job)];
 expect(playbackLinks(responseJobs[0])).toEqual({});await ensurePlaybackAccess(db(),[item],responseJobs);
 expect(playbackLinks(responseJobs[0]).playback_url).toContain('signed.token.value');expect(playbackLinks(responseJobs[0]).thumbnail_url).toContain('signed.token.value');expect(requests).toHaveLength(0);
});
