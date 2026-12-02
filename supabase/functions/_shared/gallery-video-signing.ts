// Private Stream signing material never leaves the server. Its DB copy is AES-GCM encrypted.
const encode=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const decode=(value:string)=>Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
async function wrappingKey(secret:string){if(!secret)throw Error('SIGNING_UNAVAILABLE');return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret)),{name:'AES-GCM'},false,['encrypt','decrypt']);}
export async function encryptSigningMaterial(value:string,secret:string){const iv=crypto.getRandomValues(new Uint8Array(12));const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await wrappingKey(secret),new TextEncoder().encode(value)));return encode(iv)+'.'+encode(encrypted);}
export async function decryptSigningMaterial(value:string,secret:string){const [iv,encrypted]=value.split('.');return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv)},await wrappingKey(secret),decode(encrypted)));}
export async function signVideoToken(key:CryptoKey,keyId:string,uid:string,now=Date.now()) {
 const exp=Math.floor(now/1000)+600;
 const header=encode(new TextEncoder().encode(JSON.stringify({alg:'RS256',kid:keyId})));
 const payload=encode(new TextEncoder().encode(JSON.stringify({sub:uid,kid:keyId,exp,downloadable:true})));
 const unsigned=header+'.'+payload;
 return unsigned+'.'+encode(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(unsigned))));
}
let cached:Promise<{key:CryptoKey;id:string}>|null=null;
async function loadKey(db:any,request:(path:string,method?:string,body?:unknown)=>Promise<any>) {
 await db.from('gallery_video_signing_key').upsert({id:1},{onConflict:'id',ignoreDuplicates:true});
 const {data:row,error}=await db.from('gallery_video_signing_key').select('key_id,jwk_encrypted').eq('id',1).single();if(error||!row)throw Error('SIGNING_UNAVAILABLE');
 let id=row.key_id,encrypted=row.jwk_encrypted;
 const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
 if(!id||!encrypted){
  const {data:claim,error:claimError}=await db.from('gallery_video_signing_key').update({lease_until:new Date(Date.now()+30000).toISOString()}).eq('id',1).is('key_id',null).or('lease_until.is.null,lease_until.lt.'+new Date().toISOString()).select('id').maybeSingle();
  if(claimError||!claim)throw Error('SIGNING_PENDING');
  let createdId:string|undefined;
  try{
   const created=await request('/keys','POST');createdId=created.id;if(typeof createdId!=='string'||typeof created.jwk!=='string')throw Error('SIGNING_UNAVAILABLE');
   encrypted=await encryptSigningMaterial(created.jwk,secret);id=createdId;
   const {error:saveError}=await db.from('gallery_video_signing_key').update({key_id:id,jwk_encrypted:encrypted,lease_until:null}).eq('id',1);if(saveError)throw Error('SIGNING_UNAVAILABLE');
  }catch{
   if(createdId){
    // A lost database response can still mean the key was saved. Never revoke that committed key.
    const check=await db.from('gallery_video_signing_key').select('key_id').eq('id',1).maybeSingle();
    if(!check.error&&check.data?.key_id!==createdId)await request('/keys/'+createdId,'DELETE').catch(()=>undefined);
   }
   await db.from('gallery_video_signing_key').update({lease_until:null}).eq('id',1);throw Error('SIGNING_UNAVAILABLE');
  }
 }
 const raw=await decryptSigningMaterial(encrypted,secret);
 const key=await crypto.subtle.importKey('jwk',JSON.parse(atob(raw)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 return {key,id};
}
export async function signGalleryVideoAccess(db:any,uid:string,request:(path:string,method?:string,body?:unknown)=>Promise<any>){
 if(!cached)cached=loadKey(db,request).catch(error=>{cached=null;throw error;});
 const {key,id}=await cached;return signVideoToken(key,id,uid);
}
