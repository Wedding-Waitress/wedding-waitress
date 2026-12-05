import {act,renderHook} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {useUploadNameKeyboardReveal} from './useUploadNameKeyboardReveal';
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();document.body.innerHTML='';});
it('reveals the heading and complete input after the keyboard viewport shrinks while preserving focus',()=>{
 const section=document.createElement('section'),heading=document.createElement('h3'),input=document.createElement('input');section.append(heading,input);document.body.append(section);input.focus();
 const viewport=Object.assign(new EventTarget(),{offsetTop:0,height:800});vi.stubGlobal('visualViewport',viewport);
 let top=400;vi.spyOn(section,'getBoundingClientRect').mockImplementation(()=>({top,bottom:top+100,height:100,left:0,right:200,width:200,x:0,y:top,toJSON(){}}));
 vi.spyOn(window,'scrollBy').mockImplementation((options)=>{top-=(options as ScrollToOptions).top||0;});
 vi.stubGlobal('requestAnimationFrame',(callback:FrameRequestCallback)=>{callback(0);return 1;});vi.stubGlobal('cancelAnimationFrame',vi.fn());
 const{unmount}=renderHook(()=>useUploadNameKeyboardReveal(true,{current:section},{current:input}));
 viewport.height=350;act(()=>viewport.dispatchEvent(new Event('resize')));
 expect(top).toBeGreaterThanOrEqual(16);expect(top+100).toBeLessThanOrEqual(334);expect(document.activeElement).toBe(input);
 const scrolls=vi.mocked(window.scrollBy).mock.calls.length;unmount();viewport.height=250;viewport.dispatchEvent(new Event('resize'));expect(vi.mocked(window.scrollBy)).toHaveBeenCalledTimes(scrolls);
});
it('does not move the page before validation or after the name loses focus',()=>{const section=document.createElement('section'),input=document.createElement('input');section.append(input);document.body.append(section);const scroll=vi.spyOn(window,'scrollBy').mockImplementation(()=>{});const{rerender}=renderHook(({required})=>useUploadNameKeyboardReveal(required,{current:section},{current:input}),{initialProps:{required:false}});rerender({required:true});expect(scroll).not.toHaveBeenCalled();});
