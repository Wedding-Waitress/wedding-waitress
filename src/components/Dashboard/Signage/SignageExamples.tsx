import React from 'react';
import styles from './SignageExamples.module.css';

const EXAMPLES = [
 {style:'burgundy',art:'/invitation-gallery/Floral_burgundy-cream-rose-watercolor-corner.jpg',title:'YOUR SEAT',script:'Awaits',instruction:'SCAN TO FIND YOUR SEAT',names:'SOPHIE & JASON',date:'20 · 02 · 2027'},
 {style:'autumn',art:'/images/stationery-samples/sample-autumn-original.png',title:'Find your',script:'place',instruction:'YOUR TABLE IS A SCAN AWAY',names:'OLIVIA & ETHAN',date:'17 · 04 · 2027'},
 {style:'lantern',art:'/images/stationery-samples/sample-lantern-original.png',title:'A place for',script:'you',instruction:'SCAN & TAKE YOUR SEAT',names:'AMELIA & OLIVER',date:'12 · 06 · 2027'},
 {style:'blue',art:'/images/stationery-samples/sample-blue-yellow-original.png',title:'Take your seat',script:'with love',instruction:'SCAN TO FIND YOUR TABLE',names:'CHARLOTTE & LIAM',date:'16 · 10 · 2027'},
] as const;

export function SignageExamples() {
 return <section className={styles.examples} aria-label="Seating sign examples">
  <h4 className={styles.heading}>Your Sign Could Look Like This</h4>
  <div className={styles.grid}>
   {EXAMPLES.map((example,index)=><figure key={example.style} className={styles.figure}>
    <div data-dashboard-artwork data-signage-example data-example-style={example.style} className={styles.sign} style={{backgroundImage: `url("${example.art}")`}}>

     <div className={styles.content}>
      <div className={styles.title}>{example.title}<span className={styles.script}>{example.script}</span></div>
      <div className={styles.instruction}>{example.instruction}</div>
      <div className={styles.code}><img src="/images/stationery-samples/wedding-waitress-sample-qr.png" alt="Wedding Waitress website QR code" loading="eager" decoding="async"/></div>
      <div className={styles.names}>{example.names}</div>
      <div className={styles.date}>{example.date}</div>
     </div>
    </div>
    <figcaption>Example {index+1} · QR opens Wedding Waitress</figcaption>
   </figure>)}
  </div>
 </section>;
}
