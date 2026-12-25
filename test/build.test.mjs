import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSite, LANGUAGES } from '../scripts/build.mjs';
import { translations } from '../src/translations.mjs';

const site = buildSite();
const pages = { es: site['index.html'], en: site['en/index.html'] };
const count = (text, pattern) => (text.match(pattern) || []).length;

test('shouldBeTheSameAsThePublishedFiles', () => {
  for (const [path, content] of Object.entries(site)) {
    assert.equal(readFileSync(new URL(`../docs/${path}`, import.meta.url), 'utf8'), content, `run: node scripts/build.mjs (${path})`);
  }
});

test('shouldBeTranslatedWithTheSameKeysInBothLanguages', () => {
  assert.deepEqual(Object.keys(translations.es).sort(), Object.keys(translations.en).sort());
});

for (const [lang, html] of Object.entries(pages)) {
  test(`shouldBeServedInItsOwnLanguageWithoutJavaScript (${lang})`, () => {
    assert.match(html, new RegExp(`<html lang="${lang}">`));
    assert.ok(html.includes(translations[lang]['about.p3']));
    assert.ok(!html.includes(translations[lang === 'es' ? 'en' : 'es']['about.p3']));
    assert.equal(count(html, /data-i18n|\{\{/g), 0);
  });

  test(`shouldBeDescribedForSearchEngines (${lang})`, () => {
    assert.equal(count(html, /<h1[ >]/g), 1);
    assert.ok(html.includes(`<link rel="canonical" href="${LANGUAGES[lang].url}" />`));
    for (const other of ['es', 'en']) {
      assert.ok(html.includes(`<link rel="alternate" hreflang="${other}" href="${LANGUAGES[other].url}" />`));
    }
    assert.equal(count(html, /hreflang="x-default"/g), 1);
    const person = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(person.name, 'Jerges Bello');
    assert.equal(person.jobTitle, translations[lang]['meta.job']);
  });

  test(`shouldBeLinkedWithPathsThatWorkFromAnyFolder (${lang})`, () => {
    assert.equal(count(html, /(?:src|href)="(?!https?:|\/|#|data:|mailto:)/g), 0);
  });
}

test('shouldBeListedInTheSitemapThatRobotsPointsTo', () => {
  for (const { url } of Object.values(LANGUAGES)) assert.ok(site['sitemap.xml'].includes(`<loc>${url}</loc>`));
  assert.match(site['robots.txt'], /Sitemap: https:\/\/jerges\.roboteam\.es\/sitemap\.xml/);
});
