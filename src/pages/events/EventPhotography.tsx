import React from 'react';
export const EventPhoto: React.FC<{name:string}> = ({name}) => <div className="ww-event-photo"><img src={'/images/events/'+name+'-960.webp'} srcSet={'/images/events/'+name+'-480.webp 480w, /images/events/'+name+'-960.webp 960w'} sizes="(min-width:1024px) 390px, (min-width:640px) 48vw, 100vw" width="960" height="640" alt="" loading="lazy" decoding="async" /></div>;
