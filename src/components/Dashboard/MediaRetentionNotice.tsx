import React from 'react';
import {Link} from 'react-router-dom';
import {usePaidAccessState} from '@/hooks/usePaidAccessState';
import {useUserPlan} from '@/hooks/useUserPlan';
import styles from './MediaRetentionNotice.module.css';

const PackageMediaDetails=({cards=false}:{cards?:boolean})=> <div className={cards?styles.detailCard:"mt-4 space-y-1 border-t border-[#cdb99e] pt-4"}><p>One event included. Additional events available to purchase. Six months of account recovery after paid expiry.</p><p>Up to 5,000 images, including photo booth images, and 100 videos per event. Videos up to five minutes and 600 MB each.</p><p>200 GB shared media storage per event inside Wedding Waitress, not externally.</p></div>;

function MemoryHearts(){return <svg data-memory-hearts width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path vectorEffect="non-scaling-stroke" transform="translate(0 0) scale(.68)" d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"/><path vectorEffect="non-scaling-stroke" transform="translate(8 7) scale(.68)" d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"/></svg>}
function NoticeContent({cards,packages,children,classicHeading=false}:{cards:boolean;packages:boolean;children:React.ReactNode;classicHeading?:boolean}) {
 if(!cards)return <><h2 data-ww-large-heading="compact" className={styles.heading}>Keep your event memories</h2>{children}{packages&&<PackageMediaDetails/>}</>;
 return <>{classicHeading?<h2 data-ww-large-heading="compact" className={styles.heading}>Keep your event memories</h2>:<h2 data-memory-heading className={styles.dashboardHeading}><MemoryHearts/>Keep Your Event Memories</h2>}<div className={styles.textGrid}><div className={styles.detailCard}>{children}</div>{packages&&<PackageMediaDetails cards/>}</div></>;
}
export function MediaRetentionNotice({always=false,dashboardCards=false,classicHeading=false}:{always?:boolean;dashboardCards?:boolean;classicHeading?:boolean}) {
 const {state}=usePaidAccessState();
 const {hasPlatformOwnerAccess}=useUserPlan();
 if(!state?.paid_plan||!state.expires_at||hasPlatformOwnerAccess)return always?<aside aria-label="Media retention policy" className={`${styles.notice} rounded-lg border border-[#cdb99e] bg-[#fff8f3] p-4 text-sm leading-6 text-[#382116]`}><NoticeContent classicHeading={classicHeading} cards={dashboardCards} packages><p>Your package includes twelve months from payment, followed by thirty days for media downloads only.</p><p className="font-semibold text-[#a31616]">After that deadline, photos, videos, audio recordings and photo booth captures are permanently deleted and cannot be recovered.</p><p>Planning records and written guestbook messages are retained. Account recovery does not restore deleted media.</p></NoticeContent></aside>:null;
 const expiry=new Date(state.expires_at),deadline=new Date(state.download_only_ends_at??expiry.getTime()+30*86400000);
 if(!Number.isFinite(expiry.getTime())||!Number.isFinite(deadline.getTime()))return null;
 const now=Date.now(),urgent=expiry.getTime()-now<=30*86400000;
 if(!always&&!urgent)return null;
 const format=(date:Date)=>date.toLocaleString('en-AU',{dateStyle:'long',timeStyle:'short',timeZone:'Australia/Sydney'});
 return <aside aria-label="Media download deadline" role={urgent?'alert':undefined} className={`${styles.notice} rounded-lg border border-red-300 bg-[#fff8f3] p-4 text-sm leading-6 text-[#382116]`}>
  <NoticeContent classicHeading={classicHeading} cards={dashboardCards} packages={always}>
  <p>Your package includes twelve months from payment. Paid access ends on {format(expiry)} (Sydney time), followed by thirty days for media downloads only.</p>
  <p className="font-semibold text-[#a31616]">Important: Download photos, videos, audio recordings and photo booth captures before {format(deadline)} (Sydney time). After this deadline, this media will be permanently deleted and cannot be recovered.</p>
  <p>Planning records and written guestbook messages are retained. Account recovery does not restore deleted media.</p>
  </NoticeContent>
  <Link className="font-bold underline" to="/dashboard/photo-video-gallery/photo-video-sharing">{now<deadline.getTime()?'Download your media':'View media download status'}</Link>
 </aside>;
}
