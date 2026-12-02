import {expect,it} from 'vitest';
import {playbackLinks,pendingPlaybackItems,streamHost} from '../../supabase/functions/_shared/gallery-video-playback';
const now=Date.now();const job={item_id:'v',processor_id:'private-id',status:'ready',stream_host:'https://customer-test.cloudflarestream.com',signed_access:'signed.token.value',access_expires_at:new Date(now+600000).toISOString(),attempts:0};
it('returns only token-protected native playback and small image thumbnails',()=>{
 const links=playbackLinks(job,now);expect(links.playback_url).toContain('/signed.token.value/downloads/default.mp4');expect(links.thumbnail_url).toContain('/signed.token.value/thumbnails/thumbnail.jpg');expect(links.thumbnail_url).toContain('width=320');expect(JSON.stringify(links)).not.toContain('private-id');
});
it('does not expose expired or unfinished processor links',()=>{
 expect(playbackLinks({...job,status:'processing'},now)).toEqual({});expect(playbackLinks({...job,access_expires_at:new Date(now-1000).toISOString()},now)).toEqual({});
});
it('rejects external processor output hosts and unencrypted URLs',()=>{
 expect(()=>streamHost('https://attacker.invalid/private-id/downloads/default.mp4','private-id')).toThrow();expect(()=>streamHost('http://videodelivery.net/private-id/downloads/default.mp4','private-id')).toThrow();expect(()=>streamHost('https://customer-test.cloudflarestream.com/other/downloads/default.mp4','private-id')).toThrow();
});
it('limits processing to two authorized videos and never handles private video wishes',()=>{
 const items=Array.from({length:20},(_,i)=>({id:String(i),kind:'video'}));items.unshift({id:'private',kind:'video',source_category:'video_wishes'} as any);expect(pendingPlaybackItems(items,[],now).map(x=>x.id)).toEqual(['0','1']);
});
it('reuses ready jobs, respects leases and retry backoff, and stops repeated failures',()=>{
 const items=['v','leased','retry','failed','new'].map(id=>({id,kind:'video'}));const jobs=[job,{...job,item_id:'leased',status:'processing',lease_until:new Date(now+60000).toISOString()},{...job,item_id:'retry',status:'error',next_attempt_at:new Date(now+60000).toISOString()},{...job,item_id:'failed',status:'error',attempts:3}];expect(pendingPlaybackItems(items,jobs,now).map(x=>x.id)).toEqual(['new']);
});

it('retains a still-valid URL during its renewal window instead of switching back to the camera original',()=>{
 expect(playbackLinks({...job,access_expires_at:new Date(now+15000).toISOString()},now).playback_url).toContain('signed.token.value');
});
