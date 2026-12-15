import {afterEach,describe,it,expect,vi} from 'vitest';
import {isDarkNeutralBorder,updateSoftInterfaceBorders,startSoftInterfaceBorders} from './softInterfaceBorders';
afterEach(()=>{document.body.innerHTML='';});
describe('existing dark interface border normalization',()=>{
 it.each(['rgb(0, 0, 0)','rgb(71, 44, 29)','rgb(112, 69, 47)','rgba(150, 122, 89, 0.8)'])('recognizes %s',color=>expect(isDarkNeutralBorder(color)).toBe(true));
 it.each(['transparent','rgba(0, 0, 0, 0)','rgba(0, 0, 0, 0.1)','rgb(205, 185, 158)','rgb(220, 38, 38)','rgb(22, 163, 74)','rgb(30, 64, 175)'])('preserves %s',color=>expect(isDarkNeutralBorder(color)).toBe(false));
 it('changes only visible dark sides and does not add borders',()=>{
  document.body.innerHTML='<div id="root"><button id="none" style="border:0">Plain</button><div id="side" style="border-top:2px solid black;border-bottom:1px solid red">Panel</div></div>';
  updateSoftInterfaceBorders();
  expect(document.getElementById('none')?.hasAttribute('data-ww-soft-border-top')).toBe(false);
  expect(document.getElementById('side')?.hasAttribute('data-ww-soft-border-top')).toBe(true);
  expect(document.getElementById('side')?.hasAttribute('data-ww-soft-border-bottom')).toBe(false);
 });
 it('preserves printed artwork, color selections and validation borders, including portal artwork',()=>{
  document.body.innerHTML='<div id="root"><div data-print-mirror-document><div id="paper" style="border:1px solid black">Document</div></div><input id="error" aria-invalid="true" style="border:1px solid black"/><input id="color" type="color" style="border:1px solid black"/></div><div role="dialog"><button id="portal" style="border:1px solid black">Action</button><div data-dashboard-artwork><div id="art" style="border:1px solid black">Artwork</div></div></div>';
  updateSoftInterfaceBorders();
  for(const id of ['paper','error','color','art'])expect(document.getElementById(id)?.hasAttribute('data-ww-soft-border-top')).toBe(false);
  expect(document.getElementById('portal')?.hasAttribute('data-ww-soft-border-top')).toBe(true);
 });
 it('re-evaluates changed states rather than retaining a prior neutral-border annotation',()=>{
  document.body.innerHTML='<div id="root"><button id="action" style="border:1px solid black">Action</button></div>';
  updateSoftInterfaceBorders();const button=document.getElementById('action')!;
  expect(button.hasAttribute('data-ww-soft-border-top')).toBe(true);
  button.style.borderColor='red';updateSoftInterfaceBorders(button);
  expect(button.hasAttribute('data-ww-soft-border-top')).toBe(false);
 });
});

describe('approved dashboard border paint boundaries',()=>{
 afterEach(()=>{document.body.removeAttribute('data-ww-dashboard-stage-two');});
 it('annotates only visible neutral sides without changing author widths or hidden dividers',()=>{
  document.body.setAttribute('data-ww-dashboard-stage-two','');
  document.body.innerHTML='<div id="root"><div id="panel" style="border:2px solid rgb(47,27,20);border-bottom-color:transparent"></div><div id="gold" style="border:1px solid rgb(205,185,158)"></div><div data-print-mirror-document><div id="paper" style="border:1px solid rgb(47,27,20)"></div></div><input id="error" aria-invalid="true" style="border:1px solid red"/></div>';
  updateSoftInterfaceBorders();
  expect(document.getElementById('panel')).toHaveAttribute('data-ww-dashboard-border-top');
  expect(document.getElementById('panel')).not.toHaveAttribute('data-ww-dashboard-border-bottom');
  expect(document.getElementById('panel')?.style.borderTopWidth).toBe('2px');
  expect(document.getElementById('gold')).toHaveAttribute('data-ww-dashboard-border-top');
  for(const id of ['paper','error'])expect(document.getElementById(id)).not.toHaveAttribute('data-ww-dashboard-border-top');
  expect(document.body).not.toHaveAttribute('data-ww-border-measuring');
  expect(document.body).not.toHaveAttribute('data-ww-border-measuring-quiet');
 });
 it('keeps public page borders unchanged while including the explicitly marked sign-in dialog',()=>{
  document.body.innerHTML='<div id="root"><div id="public" style="border:1px solid rgb(47,27,20)"></div></div><div role="dialog" data-ww-auth-dialog><input id="auth" style="border:1px solid rgb(47,27,20)"/></div>';
  updateSoftInterfaceBorders();
  expect(document.getElementById('public')).not.toHaveAttribute('data-ww-dashboard-border-top');
  expect(document.getElementById('auth')).toHaveAttribute('data-ww-dashboard-border-top');
  document.getElementById('auth')!.style.borderColor='transparent';updateSoftInterfaceBorders();
  expect(document.getElementById('auth')).not.toHaveAttribute('data-ww-dashboard-border-top');
 });
});

it('keeps a subtree border refresh from invalidating the full dashboard',()=>{
 document.body.setAttribute('data-ww-dashboard-stage-two','');
 try{
  document.body.innerHTML='<div id="root"><div id="other" style="border:1px solid rgb(47,27,20)"></div><section id="changed"><button style="border:1px solid rgb(47,27,20)">Edit</button></section></div>';
  const observer=new MutationObserver(()=>{});observer.observe(document.body,{attributes:true});
  const changed=document.getElementById('changed')!;
  updateSoftInterfaceBorders(changed);
  expect(observer.takeRecords()).toHaveLength(0);
  expect(changed).not.toHaveAttribute('data-ww-border-measuring');
  expect(changed).not.toHaveAttribute('data-ww-border-measuring-quiet');
  expect(changed.querySelector('button')).toHaveAttribute('data-ww-dashboard-border-top');
  expect(document.getElementById('other')).not.toHaveAttribute('data-ww-dashboard-border-top');
  observer.disconnect();
 }finally{document.body.removeAttribute('data-ww-dashboard-stage-two');}
});

it('batches sibling mutations without invalidating their shared parent or unchanged neighbours',async()=>{
 document.body.setAttribute('data-ww-dashboard-stage-two','');
 document.body.innerHTML='<div id="root"><section id="rows"><div id="left" style="border:1px solid black"></div><div id="right" style="border:1px solid black"></div><div id="unchanged" style="border:1px solid black"></div></section></div>';
 const stop=startSoftInterfaceBorders(),records:MutationRecord[]=[];
 const styles=vi.spyOn(window,'getComputedStyle');
 const observer=new MutationObserver(changes=>records.push(...changes));
 observer.observe(document.body,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['data-ww-border-measuring-quiet']});
 document.getElementById('left')!.style.borderWidth='2px';
 document.getElementById('right')!.style.borderWidth='2px';
 const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
 await frame();await frame();
 expect(records.filter(record=>record.oldValue===null).map(record=>(record.target as Element).id)).toEqual(['left','right']);
 expect(styles.mock.calls.some(([element])=>element.id==='unchanged')).toBe(false);
 styles.mockRestore();
 observer.disconnect();stop();document.body.removeAttribute('data-ww-dashboard-stage-two');
});

it('avoids style queries for borderless guest-row text while retaining outlined controls',()=>{
 document.body.setAttribute('data-ww-dashboard-stage-two','');
 document.body.innerHTML='<div id="root"><div class="ww-guest-list-page"><table><tbody><tr data-guest-id="fixture"><td><span id="text">Guest</span><button id="button" style="border:1px solid black">Edit</button><span id="badge" class="border" style="border:1px solid black">Detail</span></td></tr></tbody></table></div></div>';
 const styles=vi.spyOn(window,'getComputedStyle');
 updateSoftInterfaceBorders();
 expect(styles.mock.calls.some(([element])=>element.id==='text')).toBe(false);
 expect(document.getElementById('button')).toHaveAttribute('data-ww-dashboard-border-top');
 expect(document.getElementById('badge')).toHaveAttribute('data-ww-dashboard-border-top');
 styles.mockRestore();document.body.removeAttribute('data-ww-dashboard-stage-two');
});


it('does not invalidate new borderless wrappers while measuring their descendants',()=>{
 document.body.setAttribute('data-ww-dashboard-stage-two','');
 try{
  document.body.innerHTML='<div id="root"><section id="plain" style="border:0"><button id="outlined" style="border:1px solid black">Edit</button></section></div>';
  const observer=new MutationObserver(()=>{});observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-ww-border-measuring-quiet']});
  updateSoftInterfaceBorders();
  const paused=observer.takeRecords().map(record=>(record.target as Element).id);
  expect(paused).not.toContain('plain');expect(paused).not.toContain('root');expect(paused).toContain('outlined');
  expect(document.getElementById('outlined')).toHaveAttribute('data-ww-dashboard-border-top');
  observer.disconnect();
 }finally{document.body.removeAttribute('data-ww-dashboard-stage-two');}
});


it('still pauses an in-flight author border transition before measurement',()=>{
 document.body.setAttribute('data-ww-dashboard-stage-two','');
 document.body.innerHTML='<div id="root"><button id="changing" style="border:1px solid black">Edit</button></div>';
 const target=document.getElementById('changing')!, original=document.getAnimations;
 Object.defineProperty(document,'getAnimations',{configurable:true,value:()=>[{transitionProperty:'border-top-width',effect:{target}}]});
 const log:string[]=[], originalRead=window.getComputedStyle.bind(window), originalSet=Element.prototype.setAttribute;
 const read=vi.spyOn(window,'getComputedStyle').mockImplementation((element,pseudo)=>{if(element===target)log.push('read');return originalRead(element,pseudo);});
 const write=vi.spyOn(Element.prototype,'setAttribute').mockImplementation(function(this:Element,name,value){if(this===target&&name==='data-ww-border-measuring-quiet')log.push('pause');return originalSet.call(this,name,value);});
 try{updateSoftInterfaceBorders(target);expect(log.indexOf('pause')).toBeLessThan(log.indexOf('read'));expect(target).toHaveAttribute('data-ww-dashboard-border-top');}
 finally{read.mockRestore();write.mockRestore();Object.defineProperty(document,'getAnimations',{configurable:true,value:original});document.body.removeAttribute('data-ww-dashboard-stage-two');}
});

it('does not rescan a nested dirty subtree already covered by an inserted parent',()=>{
 document.body.innerHTML='<div id="root"><section id="parent"><div id="child"><button style="border:1px solid black">Edit</button></div></section></div>';
 const parent=document.getElementById('parent')!, child=document.getElementById('child')!;
 const scan=vi.spyOn(child,'querySelectorAll');
 try {updateSoftInterfaceBorders(document.body,[parent,child]);expect(scan).not.toHaveBeenCalled();expect(child.querySelector('button')).toHaveAttribute('data-ww-soft-border-top');}
 finally {scan.mockRestore();}
});
