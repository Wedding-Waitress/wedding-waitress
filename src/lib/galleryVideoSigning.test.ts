import {webcrypto} from 'node:crypto';import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {encryptSigningMaterial,decryptSigningMaterial,signVideoToken} from '../../supabase/functions/_shared/gallery-video-signing';
beforeEach(()=>vi.stubGlobal('crypto',webcrypto));afterEach(()=>vi.unstubAllGlobals());
it('encrypts stored signing material with an authenticated random IV instead of saving a plaintext private key',async()=>{
 const a=await encryptSigningMaterial('private-key-material','server-secret'),b=await encryptSigningMaterial('private-key-material','server-secret');expect(a).not.toBe(b);expect(a).not.toContain('private-key-material');expect(await decryptSigningMaterial(a,'server-secret')).toBe('private-key-material');
});
it('rejects encrypted signing material when the wrapping secret is wrong or ciphertext is tampered',async()=>{
 const value=await encryptSigningMaterial('private-key-material','server-secret');await expect(decryptSigningMaterial(value,'wrong-secret')).rejects.toThrow();const parts=value.split('.');await expect(decryptSigningMaterial(parts[0]+'.'+(parts[1][0]==='A'?'B':'A')+parts[1].slice(1),'server-secret')).rejects.toThrow();
});
it('creates a verifiable ten-minute RS256 token restricted to the intended private video',async()=>{
 const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},false,['sign','verify']);
 const now=1800000000000,token=await signVideoToken(pair.privateKey,'signing-id','video-id',now);const [header,payload,signature]=token.split('.');const decode=(value:string)=>Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
 expect(JSON.parse(new TextDecoder().decode(decode(header)))).toEqual({alg:'RS256',kid:'signing-id'});expect(JSON.parse(new TextDecoder().decode(decode(payload)))).toEqual({sub:'video-id',kid:'signing-id',exp:Math.floor(now/1000)+600,downloadable:true});
 expect(await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pair.publicKey,decode(signature),new TextEncoder().encode(header+'.'+payload))).toBe(true);
});
