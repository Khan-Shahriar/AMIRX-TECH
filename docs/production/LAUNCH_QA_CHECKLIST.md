# AMRIX Tech — Launch QA Checklist (Performance, Accessibility & SEO) (G10)

| Area | Check | Status | Notes / Evidence |
|---|---|---|---|
| **Performance** | `vite build` production bundle & code splitting | **PASS** | `vite build` succeeds in <1s; routes & `three-vendor` (`131.62 kB` gzip) are lazy-loaded |
| **Performance** | API request timeout protection | **PASS** | `apiClient.ts` enforces `20000ms` default timeout (`REQUEST_TIMEOUT` 408) |
| **Performance** | Live Lighthouse / Core Web Vitals | **NOT VERIFIED** | Requires live browser run against deployed URLs |
| **Accessibility** | Reduced motion support (`prefers-reduced-motion`) | **PASS** | `<MotionConfig reducedMotion="user">` + `usePrefersReducedMotion()` |
| **Accessibility** | Semantic FAQ accordion & focus states | **PASS** | `aria-expanded`, `aria-controls`, `role="region"`, `focus-visible:ring-2` |
| **Accessibility** | Live screen-reader / axe browser audit | **NOT VERIFIED** | Pending live browser session |
| **SEO** | Global `<title>`, meta description, canonical, OG/Twitter | **PASS** | Verified in `index.html` |
| **SEO** | Dynamic article `<title>` & meta description | **PASS** | Verified in `InsightArticlePage` (`applyDocumentMeta`) |
| **SEO** | `public/robots.txt` & `public/sitemap.xml` | **PASS** | Added in Stage F; disallows `/portal`, `/admin`, and auth routes |
