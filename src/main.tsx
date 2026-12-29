import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const pageUrl = window.location.origin + window.location.pathname;
const imageUrl = new URL('/screenshots/01_full_adder_3ics.png', window.location.origin).href;

let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
if (!canonical) {
  canonical = document.createElement('link');
  canonical.rel = 'canonical';
  document.head.appendChild(canonical);
}
canonical.href = pageUrl;

let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
if (!ogUrl) {
  ogUrl = document.createElement('meta');
  ogUrl.setAttribute('property', 'og:url');
  document.head.appendChild(ogUrl);
}
ogUrl.content = pageUrl;

for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
  const tag = document.querySelector<HTMLMetaElement>(selector);
  if (tag) tag.content = imageUrl;
}

createRoot(document.getElementById('root')!).render(<App />);
