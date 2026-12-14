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
- GA4 property: `properties/487194395`; web stream: `11100642575`; measurement ID: `G-J3YBQMC1PM`.
- Analytics intentionally loads only on `tinyrests.com` and `www.tinyrests.com`; localhost and staging hosts must not contaminate production data.
- `content_group` must be passed in the GA `config` call. Do not move it back to `gtag('set', ...)`; that left the standard Content group dimension unset.
- Event instrumentation is split between `assets/js/script.js` (calculator/forms) and `assets/js/analytics-events.js` (passive links/reading).
- Calculator schedule parameters (`age`, `wakeTime`, `bedTime`, `napCount`, `napLength`) are deliberately stripped from the GA `page_location`; do not re-add them.
- Exact schedule values should remain local unless the user explicitly exports, shares, or emails the schedule.
- Event-scoped custom dimensions configured in GA4: `age_months`, `naps`, `trigger`, `error_type`, `custom_naps`, `custom_nap_length`, `product_id`, `location`, `source`, `method`, `target_age`, `guide`, `post_slug`, `source_post`, `domain`, `percent`.
- `custom_naps` and `custom_nap_length` are string flags (`yes`/`no`), not booleans; GA4 custom dimensions handle strings consistently.
- Event-scoped custom metrics configured in GA4: `nap_length` and `final_wake_window`, both in minutes.
- Key events configured in GA4: `calculator_completed` (once per session), `email_signup` (once per session), `contact_form_submitted` (once per session), and `affiliate_click` (once per event).
- GA4 event/user data retention is set to 14 months.

## Search Console

- `https://tinyrests.com/` is verified for the shared automation service account as `siteOwner`.
- `google1db0b37d57c57aa6.html` is the live Google verification file and must remain deployed permanently; Google periodically rechecks it.
- Local MCP credentials/config live outside git or in ignored `.devin/*.local.json` files. Never commit service-account keys or local MCP config.

## Commercial state

- Amazon product links currently have no Associates tag. Add the real tag as `amazon_associates_tag` in `_config.yml` only when an account exists.
- Email capture uses FormSubmit. FormSubmit may require activation/confirmation for the destination inbox before production signups arrive.
