import { BookOpen, Mic, Video, MonitorPlay } from 'lucide-react';
import { PublicCopy } from '@/i18n/PublicCopy';
const photoVideoExperiences = [
  {
    "id": "sharing",
    "title": "Photo & Video Sharing",
    "text": "Guests scan your event QR code and upload photos or short videos from their phone. There is no separate app for them to install, keeping participation straightforward during the celebration."
  },
  {
    "id": "gallery",
    "title": "Photo & Video Gallery",
    "text": "Shared moments come together in a dedicated event gallery for browsing. It provides one coherent view of guest contributions instead of leaving memories scattered across private messages."
  },
  {
    "id": "guestbook",
    "title": "Digital Guestbook",
    "text": "Guests can leave written, audio or video messages and well wishes, in any combination. The Digital Guestbook is available for every active event."
  },
  {
    "id": "audio-guestbook",
    "title": "Audio Guestbook",
    "text": "Guests can leave an audio message and well wishes in their own voice."
  },
  {
    "id": "video-guestbook",
    "title": "Video Guestbook",
    "text": "Guests can leave a video message and well wishes for the couple."
  },
  {
    "id": "photo-booth",
    "title": "Digital Photo Booth",
    "text": "The on-screen photo booth creates a playful capture moment for guests at the venue. It sits alongside sharing and guestbook features as part of the same event experience."
  },
  {
    "id": "live-slideshow",
    "title": "Live Slideshow",
    "text": "Turn uploaded photos into a live slideshow for a venue screen during or after the event. New guest contributions and the shared gallery become part of the celebration rather than something seen only later."
  }
] as const;
const navLabels: Record<string,string> = {sharing:'Sharing',gallery:'Gallery',guestbook:'Guestbook','photo-booth':'Photo Booth','live-slideshow':'Live Slideshow'};
function ExperienceLogo({id,title}: {id:string;title:string}) {
  if (['sharing','gallery','guestbook','photo-booth'].includes(id)) return <img className="ww-experience-logo" src={'/images/photo-video-experiences/'+id+'.png'} width="168" height="168" alt="" loading="lazy" />;
  const Icon = id === 'audio-guestbook' ? Mic : id === 'video-guestbook' ? Video : MonitorPlay;
  return <div className="ww-experience-logo ww-experience-logo-designed" aria-hidden="true"><div className="ww-experience-logo-symbol"><BookOpen size={58} strokeWidth={1.1} /><Icon size={27} strokeWidth={1.5} /></div><span><PublicCopy text={title} /></span></div>;
}
export function PhotoVideoExperiences() {
 return <section className="ww-section ww-photo-experiences"><div className="ww-container"><p className="ww-eyebrow mb-3"><PublicCopy text="Seven connected experiences" /></p><h2 id="photo-experience-heading" className="ww-title max-w-4xl"><PublicCopy text="Let guests contribute, interact and enjoy the moments together" /></h2><nav className="ww-experience-nav" aria-labelledby="photo-experience-heading">{photoVideoExperiences.map(c=><a key={c.id} className="ww-focus" href={'#'+c.id}><PublicCopy text={navLabels[c.id] || c.title} /></a>)}</nav><div className="ww-experience-grid">{photoVideoExperiences.map(c=><article key={c.id} id={c.id} className="ww-card ww-experience-card"><ExperienceLogo id={c.id} title={c.title}/><h3><PublicCopy text={c.title}/></h3><p><PublicCopy text={c.text}/></p></article>)}</div></div></section>;
}
