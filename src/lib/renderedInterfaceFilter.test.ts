import {afterEach,describe,expect,it,vi} from 'vitest';
import {createRenderedInterfaceFilter} from './renderedInterfaceFilter';
afterEach(()=>{vi.restoreAllMocks();document.body.innerHTML='';});
describe('rendered interface branches',()=>{
 it('measures a hidden responsive ancestor once without resolving its descendants',()=>{
  document.body.innerHTML='<section class="lg:hidden" style="display:none"><span id="a">One</span><span id="b">Two</span></section>';
  const read=vi.spyOn(window,'getComputedStyle'),visible=createRenderedInterfaceFilter();
  expect(visible(document.getElementById('a')!)).toBe(false);
  expect(visible(document.getElementById('b')!)).toBe(false);
  expect(read).toHaveBeenCalledTimes(1);
  expect(read.mock.calls[0][0]).toBe(document.querySelector('section'));
 });
 it('retains a responsive hidden class when its current display is visible',()=>{
  document.body.innerHTML='<section class="hidden lg:block" style="display:block"><span>Visible</span></section>';
  expect(createRenderedInterfaceFilter()(document.querySelector('span')!)).toBe(true);
 });
 it('re-evaluates display changes and respects an outer hidden ancestor',()=>{
  document.body.innerHTML='<section hidden style="display:none"><div class="hidden" style="display:block"><span>Text</span></div></section>';
  expect(createRenderedInterfaceFilter()(document.querySelector('span')!)).toBe(false);
  document.querySelector('section')!.removeAttribute('hidden');
  document.querySelector('section')!.style.display='block';
  expect(createRenderedInterfaceFilter()(document.querySelector('span')!)).toBe(true);
 });
});
