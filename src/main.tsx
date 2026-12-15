import './styles/softInterfaceBorders.css';
import './styles/largeHeadingTypography.css';
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import "@fontsource/manrope/latin.css";
import App from "./App.tsx";
import "./index.css";
import { preloadPublicLanguage } from './i18n/PublicLanguageBoundary';

preloadPublicLanguage(window.location.pathname);

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
