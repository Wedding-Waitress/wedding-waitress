import { createRenderedInterfaceFilter } from "./renderedInterfaceFilter";
/** Normalize existing dark interface outlines, including page-specific CSS and
 * portalled controls. Do not introduce borders or alter document/artwork output. */
export const SOFT_BORDER_EXCLUSIONS = [
 '[data-print-mirror-document]','[data-print-mirror-presentation]',
 '[data-dashboard-artwork]','[data-reception-room-canvas]',
 '[data-slideshow-preview-stage]','[data-signage-fit-preview]',
 '[data-a4-preview-page]','[data-dietary-a4-preview]',
 '.ww-itc-preview','.ww-placecards-preview','.ww-invitations-preview',
 '.dietary-a4-preview','#qr-preview','[class*="previewStage"]',
 '[class*="previewCanvas"]','[class*="previewSheet"]','[class*="previewViewport"]',
 '[class*="boothCapturePreview"]','[data-keep-border-color]',
 'svg','canvas','img','video','iframe','[role="progressbar"]','[role="slider"]',
 '[role="switch"]','[type="checkbox"]','[type="radio"]','[type="range"]','[type="color"]',
].join(',');
const SIDES=['top','right','bottom','left'] as const;
const PORTALS='[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"],[data-radix-popper-content-wrapper],[data-sonner-toaster]';

export function isDarkNeutralBorder(color:string) {
 const match=color.match(/^rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i);
 if(!match)return false;
 const [r,g,b]=match.slice(1,4).map(Number),alpha=match[4]===undefined?1:Number(match[4]);
 if(alpha<0.45)return false;
 const neutral=Math.max(r,g,b)-Math.min(r,g,b)<=16&&Math.max(r,g,b)<=150;
 const espresso=r<=180&&g<=160&&b<=145&&r>=g&&g>=b&&r-b>=10&&g>=r*0.45;
 return neutral||espresso;
}

const REFINED_BORDER_EXCLUSIONS = "[data-print-mirror-document], [data-print-mirror-presentation],\n      [data-individual-table-chart-page], #printA4-individual-table,\n      [data-dashboard-artwork], [data-reception-room-canvas],\n      [data-slideshow-preview-stage], [data-signage-fit-preview],\n      [data-a4-preview-page], [data-dietary-a4-preview],\n      .ww-itc-preview, .ww-placecards-preview, .ww-invitations-preview,\n      .dietary-a4-preview, #qr-preview,\n      [class*=\"previewStage\"], [class*=\"previewCanvas\"], [class*=\"previewSheet\"],\n      [class*=\"previewViewport\"], [class*=\"boothCapturePreview\"],\n      [data-ww-colour-swatch], [data-customer-colour],\n      [class*=\"colorSwatch\"], [class*=\"colorOption\"], [class*=\"swatchButton\"],\n      [data-dashboard-sidebar], [data-sidebar=\"sidebar\"],\n      [role=\"switch\"], [role=\"checkbox\"], [role=\"radio\"], [role=\"slider\"], [role=\"progressbar\"],\n      [type=\"color\"], [type=\"checkbox\"], [type=\"radio\"], [type=\"range\"],\n      [aria-invalid=\"true\"], [class*=\"avatar\" i], [class*=\"spinner\" i], .animate-spin,\n      svg, img, canvas, video, iframe";

function isNeutralInterfaceBorder(color:string){
 const match=color.match(/^rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i);
 if(!match)return false;
 const [r,g,b]=match.slice(1,4).map(Number),alpha=match[4]===undefined?1:Number(match[4]);
 return alpha>0 && ((Math.max(r,g,b)-Math.min(r,g,b)<=24&&Math.max(r,g,b)<235)
  ||(r>=g&&g>=b&&r-b>=10&&r-b<110&&g>=r*0.45&&r<245));
}

export function updateSoftInterfaceBorders(scope:ParentNode=document.body,changedScopes?:readonly ParentNode[]) {
 // A mutation batch can contain both a newly inserted panel and every row
 // appended to it. Walk each live subtree only once.
 const roots = new Set(changedScopes ?? [scope]);
 const uniqueScopes = [...roots].filter(root => {
  if (!(root instanceof Element)) return true;
  if (scope.isConnected && !root.isConnected) return false;
  for (let ancestor = root.parentNode; ancestor; ancestor = ancestor.parentNode) {
   if (roots.has(ancestor as ParentNode)) return false;
  }
  return true;
 });
 const elements=[...new Set(uniqueScopes.flatMap(root=>{
  const nodes=Array.from(root.querySelectorAll<HTMLElement>("*"));
  if(root instanceof HTMLElement)nodes.unshift(root);
  return nodes;
 }))];
 const refinedPage=document.body.hasAttribute("data-ww-dashboard-stage-two")
  ||document.body.getAttribute("data-ww-tables-reference")==="guided-setup";
 const refining=refinedPage||Boolean(document.querySelector("[data-ww-auth-dialog]"));
 const rendered=createRenderedInterfaceFilter();
 const candidates=elements.filter(element=>{
  if(!(element instanceof HTMLElement)||!(element.closest("#root")||element.closest(PORTALS)))return false;
  // Guest List owns borderless text wrappers and semantic status/action controls.
  const row=element.closest('.ww-guest-list-page [data-guest-id]');
  if(row&&element!==row&&element.closest('[data-tone],[data-stage-two-rsvp],[data-record-action-pair],[role="checkbox"],[role="radio"]'))return false;
  return (!row||element===row||element.matches('button,input,textarea,select,[role="combobox"],[class*="border"],[class*="badge" i],[class*="pill" i],[style*="border"]'))&&rendered(element);
 });
 if(!candidates.length)return;
 // Preserve author-border measurements during a genuine CSS border transition.
 // Borderless new wrappers need no style mutation just to discover that fact.
 const transitioning = new Set<Element>();
 for (const animation of document.getAnimations?.() ?? []) {
  if (!('transitionProperty' in animation) || !/^(?:border(?:-|$)|background-color$)/.test(String(animation.transitionProperty))) continue;
  const target = (animation.effect as KeyframeEffect | null)?.target;
  if (target instanceof Element) transitioning.add(target);
 }
 const measuring=new Set<HTMLElement>(),quiet=new Set<HTMLElement>();
 const pause=(element:HTMLElement)=>{if(refining&&!quiet.has(element)){element.setAttribute('data-ww-border-measuring-quiet','');quiet.add(element);}};
 try{
  // Override only an already-painted element, never its unchanged descendants.
  // New guest rows have no markers yet and need no measurement override at all.
  for(const element of candidates){
   // Existing paint and active border transitions need an author-style read.
   if(refining && transitioning.has(element) && !element.closest(SOFT_BORDER_EXCLUSIONS)) pause(element);
   if(refining&&(element.hasAttribute('data-ww-dashboard-divider')||SIDES.some(side=>element.hasAttribute('data-ww-dashboard-border-'+side)||element.hasAttribute('data-ww-soft-border-'+side)))){
    pause(element);element.setAttribute('data-ww-border-measuring','');measuring.add(element);
   }
   for(const side of SIDES){const marker='data-ww-soft-border-'+side;if(element.hasAttribute(marker))element.removeAttribute(marker);}
  }
  const measurements=candidates.map(element=>{
   if(element.closest(SOFT_BORDER_EXCLUSIONS)||element.closest('[aria-invalid=true]'))return {element,borders:[],divider:false};
   const style=getComputedStyle(element);
   return {element,divider:element.matches('[role=separator],.ww-stats-divider')&&isNeutralInterfaceBorder(style.backgroundColor),borders:SIDES.map(side=>{const width=parseFloat(style.getPropertyValue('border-'+side+'-width'));return width>0?{side,width,kind:style.getPropertyValue('border-'+side+'-style'),color:style.getPropertyValue('border-'+side+'-color')}:{side,width,kind:'none',color:'transparent'};})};
  });
  for(const {element,borders,divider}of measurements){
   const paintHere=(refinedPage||Boolean(element.closest('[data-ww-auth-dialog]')))&&!element.closest(REFINED_BORDER_EXCLUSIONS);
   const dividerPaint=paintHere&&divider;
   if(dividerPaint!==element.hasAttribute('data-ww-dashboard-divider')){
    pause(element);if(dividerPaint)element.setAttribute('data-ww-dashboard-divider','');else element.removeAttribute('data-ww-dashboard-divider');
   }
   const semantic=/(?:^|\s)(?:\S*:)?border-(?:red|rose|green|emerald|blue|sky|amber|yellow|orange|destructive|success|warning)(?:-|\s|$)/.test(element.className);
   for(const side of SIDES){
    const border=borders.find(border=>border.side===side);
    const visible=Boolean(border&&border.width>0&&border.kind!=='none'&&border.kind!=='hidden');
    const paint=Boolean(paintHere&&visible&&border&&isNeutralInterfaceBorder(border.color));
    const attribute='data-ww-dashboard-border-'+side;
    if(paint!==element.hasAttribute(attribute)){
     pause(element);if(paint)element.setAttribute(attribute,'');else element.removeAttribute(attribute);
    }
    if(!semantic&&visible&&border&&isDarkNeutralBorder(border.color)){
     pause(element);element.setAttribute('data-ww-soft-border-'+side,'');
    }
   }
  }
 }finally{
  for(const element of measuring)element.removeAttribute('data-ww-border-measuring');
  const first=quiet.values().next().value;
  if(first)void getComputedStyle(first).borderTopColor;
  for(const element of quiet)element.removeAttribute('data-ww-border-measuring-quiet');
 }
}

/** Lazy pages, editor rows, dialogs, hover and error states keep their own rules.
 * Only qualifying visible border sides get the shared screen treatment. */
export function startSoftInterfaceBorders(){
 let frame=0,stopped=false;
 const pending=new Set<ParentNode>();
 const flush=()=>{frame=0;const scopes=[...pending];pending.clear();
  // One read/write batch for sibling updates (for example, 50 guest rows).
  // Separate subtree passes would each force style resolution after the last writes.
  let common=scopes[0] instanceof Element?scopes[0]:null;
  while(common&&!scopes.every(scope=>common!.contains(scope as Node)))common=common.parentElement;
  if(common)updateSoftInterfaceBorders(common,scopes);
  else for(const scope of scopes)updateSoftInterfaceBorders(scope);
 };
 const schedule=(scope:ParentNode=document.body)=>{if(stopped)return;pending.add(scope);if(!frame)frame=requestAnimationFrame(flush);};
 const observer=new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='attributes'){
    if(!(record.target instanceof HTMLElement))continue;
    if(record.attributeName==='style'){
     const borderStyle=(css:string|null)=>(css||'').split(';').filter(part=>/^\s*(?:border(?:-[a-z-]+)?|color|display|visibility)\s*:/i.test(part)).join(';');
     if(borderStyle(record.oldValue)===borderStyle(record.target.getAttribute('style')))continue;
    }else if(record.oldValue===record.target.getAttribute(record.attributeName!))continue;
    schedule(record.target);
   }
   else for(const node of record.addedNodes)if(node instanceof HTMLElement)schedule(node);
  }
 });
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['class','style','aria-invalid','data-state','data-tone','data-status']});
 // Route chunks load their CSS before mounting. New nodes are already observed;
 // rescanning the whole page for each head/link change starves large guest lists.
 const interaction=(event:Event)=>{if(event.target instanceof HTMLElement)schedule(event.target);};
 let resizeTimer:ReturnType<typeof setTimeout>|undefined;
 const resize=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>schedule(),120);};
 for(const event of ['change'])document.addEventListener(event,interaction,true);
 window.addEventListener('resize',resize);
 updateSoftInterfaceBorders();
 return()=>{stopped=true;observer.disconnect();clearTimeout(resizeTimer);window.removeEventListener('resize',resize);
  for(const event of ['change'])document.removeEventListener(event,interaction,true);
  if(frame)cancelAnimationFrame(frame);
  document.querySelectorAll<HTMLElement>('[data-ww-soft-border-top],[data-ww-soft-border-right],[data-ww-soft-border-bottom],[data-ww-soft-border-left],[data-ww-dashboard-border-top],[data-ww-dashboard-border-right],[data-ww-dashboard-border-bottom],[data-ww-dashboard-border-left],[data-ww-dashboard-divider]').forEach(element=>{element.removeAttribute('data-ww-dashboard-divider');SIDES.forEach(side=>{element.removeAttribute(`data-ww-soft-border-${side}`);element.removeAttribute(`data-ww-dashboard-border-${side}`);});});
 };
}
