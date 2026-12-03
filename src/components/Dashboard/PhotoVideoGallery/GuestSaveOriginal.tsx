import {datedDownloadFile} from '@/lib/mediaDownloadDate';
import React, {useCallback,useEffect,useRef,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Loader2} from 'lucide-react';
import type {BrowseItem} from './GuestBrowseGallery';
import {prepareOriginalFile} from '@/lib/prepareOriginalFile';
import {guestOriginalUrl, guestDownloadCopyUrl} from './guestOriginalUrl';
import {downloadGuestOriginal} from './guestOriginalDownload';
type SaveStatus='idle'|'preparing'|'ready'|'error'|'requested';
export function useGuestOriginalSave(item:BrowseItem|null,filename:string,prefetchPhoto=true){
 const [status,setStatus]=useState<SaveStatus>('idle');const [showHint,setShowHint]=useState(false);
 const active=useRef(item?.id);active.current=item?.id;
 const resource=useRef<{id:string;url:string;file:File|null;promise:Promise<File>|null;controller:AbortController;objectUrl?:string}|null>(null);
 const release=useCallback(()=>{const previous=resource.current;previous?.controller.abort();if(previous?.objectUrl)URL.revokeObjectURL(previous.objectUrl);resource.current=null;},[]);
 const prepare=useCallback(()=>{
  if(!item) return Promise.reject(Error('NO_MEDIA'));
  const cached=resource.current;if(cached?.id===item.id){if(cached.file)return Promise.resolve(cached.file);if(cached.promise)return cached.promise;}
  release();const entry={id:item.id,url:item.signed_url,file:null as File|null,promise:null as Promise<File>|null,controller:new AbortController(),objectUrl:undefined as string|undefined};resource.current=entry;
  entry.promise=prepareOriginalFile(guestOriginalUrl(item.signed_url,filename),filename,item.mime_type,entry.controller.signal).then(file=>{if(resource.current===entry)entry.file=file;return file;}).finally(()=>{entry.promise=null;});return entry.promise;
 },[item?.id,item?.signed_url,item?.mime_type,filename,release]);
 useEffect(()=>{
  setStatus('idle');setShowHint(false);
  if(!item){release();return;}
  if(resource.current?.id!==item.id)release();
  if(prefetchPhoto&&item.kind==='photo'&&item.source_category!=='guestbook_text'){
   const begin=()=>{void prepare().catch(()=>{});};
   const image=document.querySelector<HTMLImageElement>('img[data-gallery-original-photo]');
   if(!image||(image.complete&&image.naturalWidth>0))begin();
   else {image.addEventListener('load',begin,{once:true});return()=>image.removeEventListener('load',begin);}
  }
 },[item?.id,item?.signed_url,prefetchPhoto,prepare,release]);
 useEffect(()=>()=>release(),[release]);
 const saveToFiles=useCallback(()=>{
  if(!item)return;const id=item.id;setShowHint(true);setStatus('preparing');
  void downloadGuestOriginal(guestDownloadCopyUrl(item.signed_url,filename),filename).then(()=>{if(active.current===id)setStatus('requested');},()=>{if(active.current===id){setStatus('error');setShowHint(true);}});
 },[item,filename]);
 const useFile=useCallback((original:File)=>{
  const file=datedDownloadFile(original);
  if(!item||active.current!==item.id)return;
  let native=false;try{native=typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]});}catch{}
  if(native){
   // Invoke synchronously from the tap whenever the original is already prepared.
   try{const promise=navigator.share({files:[file]});setStatus('idle');void promise.catch(cause=>{if(active.current===item.id&&cause?.name!=='AbortError'){setStatus('error');setShowHint(true);}});}catch{setStatus('error');setShowHint(true);}
  }else{saveToFiles();}
 },[item?.id,item?.kind,item?.signed_url,filename,saveToFiles]);
 const save=useCallback(()=>{
  if(!item)return;setShowHint(item.kind==='photo');
  const cached=resource.current;if(cached?.id===item.id&&cached.file){useFile(cached.file);return;}
  const id=item.id;setStatus('preparing');
  void prepare().then(file=>{
   if(active.current!==id)return;
   if(navigator.userActivation?.isActive!==false)useFile(file);else setStatus('ready');
  }).catch(error=>{
   if(active.current!==id||error?.name==='AbortError')return;
   if(error?.message==='FILE_TOO_LARGE')saveToFiles();
   else setStatus('error');
  });
 },[item?.id,item?.kind,item?.signed_url,filename,prepare,useFile,saveToFiles]);
 return {save,saveToFiles,status,showHint,photo:item?.kind==='photo'};
}
/** Inline recovery only. No intermediate dialog is shown on the normal download path. */
export function GuestSaveOriginal({saving}:{saving:ReturnType<typeof useGuestOriginalSave>}){
 const {t}=useTranslation('common');if(!saving.showHint&&saving.status==='idle')return null;
 return <aside className="absolute inset-x-16 top-20 z-30 mx-auto max-w-md rounded-lg bg-black/80 px-3 py-2 text-center text-sm text-white" aria-live="polite">
  {saving.status==='preparing'&&<span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin"/>{t('loading')}</span>}
  {(saving.status==='ready'||saving.status==='error')&&<button type="button" onClick={saving.save} className="min-h-11 underline">{saving.status==='ready'?t('mediaMobile.saveTitle'):t('retry')}</button>}
  {saving.photo&&saving.showHint&&<button type="button" onClick={saving.saveToFiles} disabled={saving.status==='preparing'} className="min-h-11 px-2 underline disabled:opacity-50">{t('mediaMobile.files')}</button>}
  {saving.photo&&saving.showHint&&<p>{t('mediaMobile.holdPhoto')}</p>}
  {!saving.photo&&saving.status==='error'&&<p role="alert">{t('error')}</p>}
 </aside>;
}
