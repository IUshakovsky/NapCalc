# TinyRests agent notes

## Project shape

- Static Jekyll site deployed to GitHub Pages from `main` by `.github/workflows/pages.yml`.
- Production domain: `https://tinyrests.com` (`CNAME` contains `tinyrests.com`).
- Core product: the browser-only baby/toddler nap calculator in `assets/js/script.js` and `_includes/nap-calculator.html`.
- Programmatic age guides live in `_nap_schedules/` and use `_layouts/nap_schedule.html`.
- Affiliate product data is centralized in `_data/affiliate_products.yml`.

## Build and validation

- Build: `bundle exec jekyll build`
- JS syntax checks: `node --check assets/js/script.js && node --check assets/js/analytics-events.js && node --check service-worker.js`
- Useful local server: `python3 -m http.server 4173 --directory _site`
- Before shipping, scan generated HTML in `_site` for duplicate/missing titles, descriptions, canonicals, H1s, broken local links, duplicate IDs, and invalid JSON-LD.
- The sitemap is hand-built from `sitemap.xml`; after changing collections or pagination, verify `/blog/`, all posts, and all age guides are included and paginated/noindex URLs are excluded.

## Editorial and trust constraints

- Do not describe Ivan or TinyRests as clinician-reviewed unless a real reviewer is added. The current trust model is transparent non-clinician authorship plus named primary sources.
- Prefer AASM, CDC, AAP/HealthyChildren.org, NICHD Safe to Sleep, PubMed, and PMC citations.
- Keep medical-disclaimer language intact on articles, the editorial policy, and the footer.

## Analytics and privacy

- GA4 measurement ID is configured in `_config.yml`; loading logic is in `_includes/analytics.html`.
- Event instrumentation is split between `assets/js/script.js` (calculator/forms) and `assets/js/analytics-events.js` (passive links/reading).
- Calculator schedule parameters (`age`, `wakeTime`, `bedTime`, `napCount`, `napLength`) are deliberately stripped from the GA `page_location`; do not re-add them.
- Exact schedule values should remain local unless the user explicitly exports, shares, or emails the schedule.

## Commercial state

- Amazon product links currently have no Associates tag. Add the real tag as `amazon_associates_tag` in `_config.yml` only when an account exists.
- Email capture uses FormSubmit. FormSubmit may require activation/confirmation for the destination inbox before production signups arrive.
