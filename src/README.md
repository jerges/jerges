# Personal site

- `src/index.html`: page template. Texts are left empty and filled from `data-i18n` keys.
- `src/translations.mjs`: every text, in Spanish and English.
- `scripts/build.mjs`: writes `docs/index.html` (Spanish, `/`), `docs/en/index.html` (English, `/en/`), `docs/sitemap.xml` and `docs/robots.txt`.

Do not edit those four files in `docs/` by hand. After changing anything in `src/`:

```bash
node scripts/build.mjs
node --test
```

Commit the generated files too: GitHub Pages publishes `docs/` on every push to `main`.
