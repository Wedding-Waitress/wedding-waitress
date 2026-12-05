import { useTranslation } from 'react-i18next';
import { publicIndividualPreviewSources, publicIndividualPreviewRows } from './publicIndividualPreviewCopy';
// Local to the illustrative public sample; existing public/tool translations are unaffected.
export function useIndividualPreviewCopy(){const{i18n}=useTranslation();const language=(i18n.resolvedLanguage||i18n.language||'en').split('-')[0];return(index:number)=>publicIndividualPreviewRows[language]?.[index]||publicIndividualPreviewSources[index];}
