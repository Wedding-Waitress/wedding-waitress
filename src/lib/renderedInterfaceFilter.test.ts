import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {createRenderedInterfaceFilter} from './renderedInterfaceFilter';
beforeEach(()=>document.body.setAttribute('data-ww-dashboard-stage-two',''));
afterEach(()=>{vi.restoreAllMocks();document.body.innerHTML='';document.body.removeAttribute('data-ww-dashboard-stage-two');});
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
  document.body.innerHTML='<section class="hidden lg:block" style="display:none"><div class="hidden lg:block" style="display:block"><span>Text</span></div></section>';
  expect(createRenderedInterfaceFilter()(document.querySelector('span')!)).toBe(false);
  document.querySelector('section')!.removeAttribute('hidden');
  document.querySelector('section')!.style.display='block';
  expect(createRenderedInterfaceFilter()(document.querySelector('span')!)).toBe(true);
 });
 it('preserves normalization for hover menus and hidden document outputs',()=>{
  document.body.innerHTML='<div class="hidden group-hover:block sm:rounded-lg"><span id="menu">Menu</span></div><div data-print-mirror-document class="hidden lg:block" style="display:none"><span id="paper">Paper</span></div>';
  const rendered=createRenderedInterfaceFilter();
  expect(rendered(document.getElementById('menu')!)).toBe(true);
  expect(rendered(document.getElementById('paper')!)).toBe(true);
 });

 it('does not prune visibility controlled by hover, print or the hidden attribute',()=>{
  document.body.innerHTML='<div class="hidden lg:block group-hover:block" style="display:none"><span id="hover">Menu</span></div><div class="hidden lg:block print:block" style="display:none"><span id="print">Print</span></div><div hidden class="hidden lg:block" style="display:none"><span id="attribute">Panel</span></div>';
  const rendered=createRenderedInterfaceFilter();
  for(const id of ['hover','print','attribute'])expect(rendered(document.getElementById(id)!)).toBe(true);
 });

 it('leaves public and guest responsive content on the existing normalization path',()=>{
  document.body.removeAttribute('data-ww-dashboard-stage-two');
  document.body.innerHTML='<div class="hidden lg:block" style="display:none"><span>Guest or public content</span></div>';
  expect(createRenderedInterfaceFilter()(document.querySelector('span')!)).toBe(true);
 });

});
