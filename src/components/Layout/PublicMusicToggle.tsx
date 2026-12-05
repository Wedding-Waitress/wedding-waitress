import { Volume2, VolumeX } from 'lucide-react';
import { usePublicCopy } from '@/i18n/usePublicCopy';
import { usePublicMusic } from './PublicMusicContext';

export function PublicMusicToggle() {
  const control = usePublicMusic();
  const copy = usePublicCopy();
  if (!control?.available) return null;
  const label = copy(control.audible || control.pending ? 'Mute sound' : 'Turn sound on');
  return <button type="button" className="ww-home-sound-toggle" data-public-music-control
    aria-label={label} title={label} aria-pressed={control.audible} aria-busy={control.pending || undefined}
    onClick={control.toggleSound}>
    <span className="ww-home-sound-toggle-ring" aria-hidden="true">
      {control.audible ? <Volume2 size={18} strokeWidth={1.8} /> : <VolumeX size={18} strokeWidth={1.8} />}
    </span>
  </button>;
}
