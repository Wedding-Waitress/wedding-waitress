import {cleanup,render,screen} from '@testing-library/react';
import{afterEach,expect,it}from'vitest';
import{createInstance}from'i18next';import{I18nextProvider}from'react-i18next';
import{PhotoVideoExperiences}from'./PhotoVideoExperiences';
import{publicPhotoVideoRefreshRows}from'@/i18n/publicPhotoVideoRefreshCopy';
afterEach(cleanup);
async function page(lang='en'){const i=createInstance();await i.init({lng:lang,resources:{},initImmediate:false});return render(<I18nextProvider i18n={i}><PhotoVideoExperiences/></I18nextProvider>);}
it('keeps seven distinct informational cards in the approved order and resolves every local link',async()=>{const{container}=await page();expect(screen.getAllByRole('heading',{level:3}).map(h=>h.textContent)).toEqual(['Photo & Video Sharing','Photo & Video Gallery','Digital Guestbook','Audio Guestbook','Video Guestbook','Digital Photo Booth','Live Slideshow']);for(const link of screen.getAllByRole('link'))expect(container.querySelector(link.getAttribute('href')!)).not.toBeNull();expect(container.querySelectorAll('article a,article button')).toHaveLength(0);expect(container.querySelectorAll('.ww-experience-logo')).toHaveLength(7);});
it.each(Object.keys(publicPhotoVideoRefreshRows))('localizes both guestbook explanations and headings in %s',async lang=>{await page(lang);const row=publicPhotoVideoRefreshRows[lang];expect(screen.getByText(row[3])).toBeInTheDocument();expect(screen.getByText(row[4])).toBeInTheDocument();expect(screen.getByRole('heading',{name:row[1]})).toBeInTheDocument();expect(screen.getByRole('heading',{name:row[2]})).toBeInTheDocument();});

it('uses each supplied medallion for its matching information card',async()=>{const{container}=await page();expect([...container.querySelectorAll('article img')].map(i=>i.getAttribute('src'))).toEqual(['photo_video_sharing','photo_video_gallery','digital_guestbook','audio_guestbook','video_guestbook','digital_photo_booth','live_slideshow'].map(name=>'/images/photo-video-supplied/'+name+'-480.webp'));});
