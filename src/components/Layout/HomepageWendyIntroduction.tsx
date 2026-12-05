import { PublicCopy } from '@/i18n/PublicCopy';
import '@/styles/HomepageWendyIntroduction.css';

function Artwork({name, small, large, width, height, className, sizes}: {name:string;small:number;large:number;width:number;height:number;className:string;sizes:string}) {
  const base='/images/homepage-wendy/'+name+'-';
  return <picture className={className} aria-hidden="true">
    <source type="image/avif" srcSet={base+small+'.avif '+small+'w, '+base+large+'.avif '+large+'w'} sizes={sizes}/>
    <img src={base+large+'.webp'} srcSet={base+small+'.webp '+small+'w, '+base+large+'.webp '+large+'w'} sizes={sizes} width={width} height={height} alt="" loading="lazy" decoding="async"/>
  </picture>;
}

export function HomepageWendyIntroduction() {
  return <section className="ww-home-introduction ww-wendy-introduction" aria-labelledby="homepage-wendy-introduction-title">
    <div className="ww-wendy-introduction-scene">
      <Artwork name="florals-left" small={340} large={680} width={680} height={710} className="ww-wendy-introduction-florals-left" sizes="(max-width:639px) 180px, (max-width:1023px) 25vw, (min-width:2048px) 680px, 33.203125vw"/>
      <div className="ww-wendy-introduction-copy">
        <h2 id="homepage-wendy-introduction-title" className="ww-title ww-wendy-introduction-heading" data-intro-line="lead"><PublicCopy text={"Created by wedding professionals with over 30 years of experience."}/></h2>
        <p className="ww-wendy-introduction-body" data-intro-line="detail"><PublicCopy text={"Wedding Waitress brings wedding and event planning into one place, saving time, reducing stress and saving you lots of money on separate tools."}/></p>
        <p className="ww-wendy-introduction-closing" data-intro-line="closing"><PublicCopy text={"This is your all in one wedding assistant."}/></p>
      </div>
      <Artwork name="wendy" small={250} large={500} width={500} height={768} className="ww-wendy-introduction-avatar" sizes="(max-width:639px) 65vw, (max-width:1023px) 360px, (min-width:2048px) 500px, 24.4140625vw"/>
      <Artwork name="florals-right" small={164} large={328} width={328} height={443} className="ww-wendy-introduction-florals-right" sizes="(max-width:639px) 145px, (max-width:1023px) 210px, (min-width:2048px) 328px, 16.015625vw"/>
    </div>
  </section>;
}
