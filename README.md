# Linwei Yuan - personal website

Static Astro + TypeScript site. Market terminal design with an "Ask in q" console and a linked Career run side-scroller.

- All content lives in `src/data/cv.ts` (from the master CV). Nothing else holds a fact.
- `npm run dev` starts the dev server; `npm run build` type-checks and builds to `dist/`; `npm test` builds and runs the tests.
- `npm run resume:pdf` rebuilds `public/Linwei_Yuan_Resume.pdf` (no phone number) from the `/resume/` page; run `npm run build` first and commit the PDF.
- `.github/workflows/deploy.yml` builds, tests and deploys to GitHub Pages on every push to `main`. It needs Pages set to "GitHub Actions" in the repository settings.
- No analytics, no cookies, fonts are self-hosted from `@fontsource`.
