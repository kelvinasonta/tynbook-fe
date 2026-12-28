import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import './index.css';
import { PublicSiteApp } from '@app/PublicSiteApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PublicSiteApp />
  </StrictMode>,
);
