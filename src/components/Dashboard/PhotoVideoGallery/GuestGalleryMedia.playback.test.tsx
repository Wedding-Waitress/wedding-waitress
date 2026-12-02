import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { GuestGalleryMedia } from './GuestGalleryMedia';
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
it.each([['video', true], ['audio', true], ['video', false]] as const)('preserves %s position and play state across signed-link renewal (%s)', (kind, playing) => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const item = { id: 'same-memory', kind, signed_url: 'first-url' } as any;
  const props = { slideshow: false, onEnded() {}, onRetry() {} };
  const view = render(<GuestGalleryMedia item={item} {...props} />);
  const element = view.container.querySelector(kind)!;
  element.currentTime = 78; fireEvent.timeUpdate(element);
  if (playing) fireEvent.play(element); else fireEvent.pause(element);
  pause.mockClear();
  view.rerender(<GuestGalleryMedia item={{ ...item, signed_url: 'renewed-url' }} {...props} />);
  expect(view.container.querySelector(kind)).toBe(element);
  element.currentTime = 0; fireEvent.pause(element); fireEvent.loadedMetadata(element);
  expect(element.currentTime).toBe(78);
  expect(play).toHaveBeenCalledTimes(playing ? 1 : 0);
  expect(pause).toHaveBeenCalledTimes(playing ? 0 : 1);
});

it('uses a compatible playback copy while keeping the original URL untouched',()=>{
 vi.spyOn(HTMLMediaElement.prototype,'pause').mockImplementation(()=>{});vi.spyOn(HTMLMediaElement.prototype,'load').mockImplementation(()=>{});
 const item={id:'video',kind:'video',signed_url:'original.mov',playback_url:'compatible.mp4',thumbnail_url:'poster.jpg'} as any;
 const view=render(<GuestGalleryMedia item={item} slideshow={false} onEnded={()=>{}} onRetry={()=>{}}/>);
 expect(view.container.querySelector('video')).toHaveAttribute('src','compatible.mp4');expect(view.container.querySelector('video')).toHaveAttribute('poster','poster.jpg');expect(item.signed_url).toBe('original.mov');
});
it('offers retry on a stalled video instead of leaving an endless loader',()=>{
 vi.useFakeTimers();vi.spyOn(HTMLMediaElement.prototype,'pause').mockImplementation(()=>{});vi.spyOn(HTMLMediaElement.prototype,'load').mockImplementation(()=>{});
 const retry=vi.fn();const view=render(<GuestGalleryMedia item={{id:'video',kind:'video',signed_url:'slow.mov'} as any} slideshow={false} onEnded={()=>{}} onRetry={retry}/>);
 act(()=>vi.advanceTimersByTime(40000));expect(view.getByRole('alert')).toBeInTheDocument();fireEvent.click(view.getByRole('button',{name:'retry'}));expect(retry).toHaveBeenCalled();vi.useRealTimers();
});

it('starts the compatible copy when an unsupported original failed before it was ready',()=>{
 const play=vi.spyOn(HTMLMediaElement.prototype,'play').mockResolvedValue();vi.spyOn(HTMLMediaElement.prototype,'pause').mockImplementation(()=>{});vi.spyOn(HTMLMediaElement.prototype,'load').mockImplementation(()=>{});
 const item={id:'video',kind:'video',signed_url:'original.mov'} as any;const props={slideshow:false,onEnded(){},onRetry(){}};
 const view=render(<GuestGalleryMedia item={item} {...props}/>);const video=view.container.querySelector('video')!;fireEvent.error(video);
 view.rerender(<GuestGalleryMedia item={{...item,playback_url:'compatible.mp4'}} {...props}/>);fireEvent.loadedMetadata(video);expect(play).toHaveBeenCalledTimes(1);
});
