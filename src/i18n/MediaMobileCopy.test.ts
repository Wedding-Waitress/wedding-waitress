import fs from 'node:fs';import {expect,it} from 'vitest';
it('provides native saving, playback recovery and accurate upload-limit copy in all 13 supported languages',()=>{
 const languages=[...new Set([...fs.readFileSync('src/components/Layout/Header.tsx','utf8').matchAll(/code:\s*'([a-z]{2})'/g)].map(x=>x[1]))];expect(languages).toHaveLength(13);
 for(const lang of languages){const copy=JSON.parse(fs.readFileSync('src/i18n/locales/'+lang+'/common.json','utf8')).mediaMobile;
 for(const key of ['start','flip','saveTitle','prepare','nativeSave','files','saveHint','largeHint','videoError','downloadStarted','photoLimits','videoLimits','holdPhoto'])expect(copy[key],lang+'.'+key).toBeTruthy();
 expect(copy.photoLimits).toContain('{{bytes}}');expect(copy.photoLimits).toContain('{{formats}}');expect(copy.videoLimits).toContain('{{bytes}}');expect(copy.videoLimits).toContain('{{minutes}}');expect(copy.videoLimits).toContain('{{formats}}');
 }
});
