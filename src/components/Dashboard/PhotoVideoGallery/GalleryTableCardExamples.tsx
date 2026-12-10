import React from 'react';
import styles from './GalleryTableCardExamples.module.css';
const designs = [
 {name:'Burgundy florals',art:'/invitation-gallery/Floral_burgundy-cream-rose-watercolor-corner.jpg'},
 {name:'Autumn florals',art:'/images/stationery-samples/sample-autumn-original.png',cropEdges:true},
 {name:'Blue and yellow florals',art:'/images/stationery-samples/sample-blue-yellow-original.png',cropEdges:true},
 {name:'Botanical ivory',art:'/images/stationery-samples/botanical-ivory.webp'},
 {name:'Red lanterns',art:'/images/stationery-samples/sample-lantern-original.png',dark:true,cropEdges:true},
];
const features=['Upload Photos & Videos','Sign Our Digital Guest Book','Leave a Voice Message','Leave a Video Message','Enjoy Our Digital Photo Booth'];
export function GalleryTableCardExamples(){return <section className={styles.examples} aria-label="Example photo sharing table cards">
 {designs.map((design,index)=><figure className={styles.figure} key={design.name}>
  <div data-dashboard-artwork data-gallery-table-example className={styles.card} data-dark={design.dark||undefined} data-crop-edges={design.cropEdges||undefined} style={{backgroundImage:'url("'+design.art+'")'}}>
   <div className={styles.copy}><h3>Scan this QR Code</h3>
    <img className={styles.qr} src="/images/stationery-samples/wedding-waitress-sample-qr.png" alt="Wedding Waitress website QR code" loading="eager"/>
    <ul>{features.map(feature=><li key={feature}>{feature}</li>)}</ul>
   </div>
  </div><figcaption>Example {index+1}</figcaption>
 </figure>)}
 </section>}
