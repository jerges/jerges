import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { translations } from '../src/translations.mjs';

const ORIGIN = 'https://jerges.roboteam.es';

export const LANGUAGES = {
  es: { path: 'index.html', url: `${ORIGIN}/` },
  en: { path: 'en/index.html', url: `${ORIGIN}/en/` },
};

const DEFAULT_LANGUAGE = 'en';

export function buildSite() {
  const template = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  const pages = Object.keys(LANGUAGES).map(lang => [LANGUAGES[lang].path, renderPage(template, lang)]);
  return { ...Object.fromEntries(pages), 'sitemap.xml': sitemap(), 'robots.txt': robots() };
}

function renderPage(template, lang) {
  const text = key => {
    const value = translations[lang][key];
    if (value === undefined) throw new Error(`Missing ${lang} translation: ${key}`);
    return value;
  };
  return template
    .replace(/(<[^>]*) data-i18n="([^"]+)"([^>]*>)/g, (_, before, key, after) => before + after + escapeHtml(text(key)))
    .replace(/ data-i18n-ph="([^"]+)"/g, (_, key) => ` placeholder="${escapeHtml(text(key))}"`)
    .replace(/\{\{json:([^}]+)\}\}/g, (_, key) => JSON.stringify(text(key)))
    .replace(/\{\{current:([^}]+)\}\}/g, (_, other) => (other === lang ? ' active" aria-current="page' : ''))
    .replaceAll('{{lang}}', lang)
    .replaceAll('{{url}}', LANGUAGES[lang].url)
    .replaceAll('{{alternates}}', alternates().map(a => `<link rel="alternate" hreflang="${a.lang}" href="${a.url}" />`).join('\n  '))
    .replace(/\{\{([^}]+)\}\}/g, (_, key) => escapeHtml(text(key)));
}

function alternates() {
  const languages = Object.entries(LANGUAGES).map(([lang, { url }]) => ({ lang, url }));
  return [...languages, { lang: 'x-default', url: LANGUAGES[DEFAULT_LANGUAGE].url }];
}

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function sitemap() {
  const links = alternates().map(a => `    <xhtml:link rel="alternate" hreflang="${a.lang}" href="${a.url}"/>`).join('\n');
  const urls = Object.values(LANGUAGES).map(({ url }) => `  <url>\n    <loc>${url}</loc>\n${links}\n  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
}

function robots() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [path, content] of Object.entries(buildSite())) {
    const target = new URL(`../docs/${path}`, import.meta.url);
    mkdirSync(dirname(fileURLToPath(target)), { recursive: true });
    writeFileSync(target, content);
  }
}
