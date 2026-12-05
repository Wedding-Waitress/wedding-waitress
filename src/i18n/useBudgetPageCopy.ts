import {useTranslation} from 'react-i18next';
import {publicBudgetPageRows,publicBudgetPageSources} from './publicBudgetPageCopy';
export function useBudgetPageCopy(){const{i18n}=useTranslation();const language=(i18n.resolvedLanguage||i18n.language||'en').split('-')[0];return publicBudgetPageRows[language]||publicBudgetPageSources;}
