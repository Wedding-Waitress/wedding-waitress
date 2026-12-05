import {render,screen} from '@testing-library/react';
import {expect,it,vi} from 'vitest';
import {HomepageWendyIntroduction} from './HomepageWendyIntroduction';
vi.mock('@/i18n/PublicCopy',()=>({PublicCopy:({text}:{text:string})=>text}));
it('keeps each approved text block selectable and distinct from decorative artwork',()=>{
 const {container}=render(<HomepageWendyIntroduction/>);
 expect(screen.getByRole('heading',{level:2,name:'Created by wedding professionals with over 30 years of experience.'})).toBeVisible();
 expect(screen.getByText('Wedding Waitress brings wedding and event planning into one place, saving time, reducing stress and saving you lots of money on separate tools.').tagName).toBe('P');
 expect(screen.getByText('This is your all in one wedding assistant.').tagName).toBe('P');
 expect(container.querySelectorAll('picture')).toHaveLength(3);
 expect(container.querySelectorAll('a,button,input,[tabindex]')).toHaveLength(0);
 container.querySelectorAll('img').forEach(image=>{expect(image).toHaveAttribute('alt','');expect(image).toHaveAttribute('loading','lazy');expect(image.getAttribute('src')).toMatch(/homepage-wendy\/(wendy|florals-left|florals-right)-\d+\.webp$/);});
 expect(container.querySelectorAll('source[type="image/avif"]')).toHaveLength(3);
});
