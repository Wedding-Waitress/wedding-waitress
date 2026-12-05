import React from 'react';
import {useTranslation} from 'react-i18next';
import {publicRunSheetDemoRows,publicRunSheetDemoSources} from '@/i18n/publicRunSheetDemoCopy';
import '@/styles/RunSheetPublicDemo.css';
export const RunSheetPublicDemo: React.FC = () => {
  const {i18n}=useTranslation();
  const language=(i18n.resolvedLanguage||i18n.language||'en').split('-')[0];
  const text=publicRunSheetDemoRows[language]||publicRunSheetDemoSources;
  return <section id="product-demo" className="ww-section ww-run-sheet-public-demo scroll-mt-24" aria-labelledby="run-sheet-demo-title"><div className="ww-container"><div className="ww-run-sheet-demo-intro"><h2 id="run-sheet-demo-title" className="ww-title">{text[0]}</h2><p className="ww-lead mt-5">{text[1]}</p></div><div className="ww-run-sheet-demo-photo"><img src="/images/planning-products/run-planning-real-1600.webp" alt="" loading="lazy" decoding="async" width="1600" height="1067" /></div></div></section>;
};
