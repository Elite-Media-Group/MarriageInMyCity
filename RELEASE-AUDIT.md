# Marriage In My City release review · December 13, 2026

This report records checks on a clean reconstruction of launch/national-guides at 5a1678f65b54c88a7a277e8bdf99efbc8459a907 plus the changes in this commit. The comparison base on main was 7c5b64c57c74586e207f9e42d41fa4d53d601f06. Confirm deployment and search status separately.

## Search and answer quality

| Local measurement | Before | Release candidate |
| --- | ---: | ---: |
| HTML pages | 1,232 | 1,232 |
| Pages reachable from home | 1,227 | 1,232 |
| Sitemap URLs | 1,217 | 1,219 |
| Eligible target guides | 1,174 | 1,176 |
| Guides with visible citations reflected in Article data | 971 | 1,001 |
| Missing or incomplete Twitter cards | 1,147 | 0 |
| Editorial pages misclassified in the state directory | 2 | 0 |
| Distinct paragraphs of 35+ words repeated across pages | 104 | 54 |

- Inventory is 51 jurisdictions including DC, 300 cities or boroughs, 500 counties, 100 planning, 50 traditions, 75 relationship and 100 travel guides. No new batch. Reworked all 30 inherited geographic guides and three earlier batch guides in the renderer. Original inputs remain available. Never publish the source directory.
- 37,855 internal anchor checks including fragments. All pages reachable within two static links. Checked unique titles, descriptions, canonical destinations, one H1, local media, image alt attribute presence, JSON parsing, sitemap and robots consistency, article URLs, visible summary parity, breadcrumbs and source links. Search inputs progressively filter existing links without creating parameter pages. Two private routes and eleven specialty pages stay excluded.
- All 851 geographic articles show a dated source. 1,884 source references among 1,001 cited target guides. The other 175 are planning and relationship advice. No identical paragraphs of 35+ words shared by two target guides. Short phrasing, paraphrases, factual accuracy and genuine local voice still need human review. The 54 shared long paragraphs remain in inherited material outside the target set, especially vendor, venue and challenge pages. Review bylined work with its author before editing it.
- Removed the nonfunctional SearchAction and legacy FAQ markup. No invented authors, star ratings, publication dates or article photos. Retained the inherited visual identity and singular canonical domain. Social previews use the existing 1200 × 630 brand image. The common social card is not presented as an editorial photograph in Article data.
- For reproducibility see [Google canonical guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [article data](https://developers.google.com/search/docs/appearance/structured-data/article) and [AI features](https://developers.google.com/search/docs/appearance/ai-features), reviewed December 13. Local eligibility cannot establish ranking, inclusion in answers or indexing.

## Source review

The 30 rewritten guides carry the actual sources, claims and review date in local-review.json. Examples include San Diego's alternative park location, Orange County's Room 350, Staten Island's Room 311, Harrisburg's screen sharing, Fort Worth's remote application and the different Dallas walk-in procedure. California and New York state information was available via official search extracts when the direct reader failed. Confirm those links in an ordinary browser.

- [Eddy County's fee schedule](https://eddycountynm.gov/185/County-Clerk) and [SB 290 final text](https://www.nmlegis.gov/Sessions/25%20Regular/final/SB0290.pdf) support $55. The checklist remains useful for ID guidance. Rechecked the [Albuquerque wedding procedure](https://metro.nmcourts.gov/services-programs/weddings/), [Cecil](https://www.mdcourts.gov/clerks/cecil/marriage) and [Oconee](https://oconeesc.com/probate-home/information/marriage-license) with [SC §20-1-220](https://www.scstatehouse.gov/code/t20c001.php) on December 13.
- Spot checks on December 13 support the distinctions already made in the guides. [Washington](https://app.leg.wa.gov/RCW/default.aspx?cite=26.04.180) distinguishes application from issue. [Utah](https://le.utah.gov/xcode/title81/chapter2/C81-2-S302_2026050620260506.pdf) and Wasatch differ on validity. [Grant County](https://grantcountynm.gov/229/Marriage-License) requests return within 30 days. Keep the shorter local instruction visible. [Nebraska](https://nebraskalegislature.gov/laws/statutes.php?statute=33-110) controls over Dodge's old fee sheet. [Iowa](https://www.legis.iowa.gov/docs/iac/rule/03-18-2026.641.98.5.pdf) separates validity from pickup. Review Richland's county eligibility against [ND §14-03-10](https://ndlegis.gov/api/cencode/t14c03.pdf), Custer's identification guidance against [South Dakota](https://doh.sd.gov/licensing-and-records/vital-records/marriage-requirements) and the [Oklahoma §43-20](https://oklegislature.gov/OK_Statutes/CompleteTitles/os43.pdf) issuance date against local instructions. Call the local office for unresolved conflicts before relying on an edge case. No office contact was made.
- The [Kansas Eighth District](https://8thkscourts.gov/197/Marriage-License-Information) and [Sedgwick](https://www.dc18.org/records) describe different processing expectations. Do not extend these to Douglas or Wyandotte. Keep the unproduced county holds in batch 134 and earlier records out of production.
- 1,381 distinct external URLs were inventoried and structurally checked. No claim that all returned successful responses or that every previously reviewed legal fact was reverified today. Recheck older sources including Montgomery County 311, and review local conflicts before final sign-off.

## Deployment and privacy

Run `node build.mjs`, `node smoke.mjs`, `node release-tests.mjs` and `python3 audit.py` from a clean checkout. Node 22+ and Python 3.10+ suffice. Netlify runs the first three automatically. Local preview and production-context builds passed. Preview builds add a site-wide noindex response header. Verify that header remotely and check that production has no such global header. Test extensionless canonical routes against [Netlify URL handling](https://docs.netlify.com/build/post-processing/overview/).

- All 869 search surfaces passed structural checks. Actual interactions were simulated with local fixtures for default Maps handoff, manual shortlist, legacy IDs, mocked Places, duplicate prevention, budget, reload and removal. Plans and private notes remain in the browser. No sign-in or account sync. Account endpoint declines submissions. No lead capture or paid requests. Analytics defaults off and respects private pages, GPC and DNT in tests. Review the existing plural contact mailbox with EMG.
- No IndexNow trigger. Its operator-only endpoint requires production context, explicit enablement, a separate secret and exact membership in the live sitemap. The public key is not a credential. Tests stub all requests. Embedded Places stays off. Keep paid services off until cost caps, rate limits, key restrictions, consent, attribution and storage obligations are verified. Wendy requires production context and explicit MIMC_ENABLE_WENDY in addition to provider credentials. Check the current service status before cutover.
- The local Chromium executable was absent and the remote browser could not reach loopback. Run `node browser-check.cjs` with Playwright and Chromium on a development machine. Optional CHROMIUM_PATH selects a local binary. Check 360, 768 and 1440 pixel layouts, keyboard order, text contrast, zoom, saved state, and any errors. This script is not a passed test. Large inherited PNGs, including the home hero, still need performance work. Verify LCP, INP and CLS on the served site.
- Inspect the linked Netlify preview for branch SHA, asset delivery, redirects, private noindex, public metadata and planner behavior. Before release, close open validation items and check the actual production target. After release verify deployed SHA independently, crawl the production sitemap, and check Search Console and Bing before recording indexing. No search submission is part of this audit.

## Hosted preview follow-up

Netlify PR 3 verified the build of 8fb60fadf4cfb3f90ab21aaff8313f034842f788 on December 13. In Chrome the state filter led to Staten Island and the topic filter to the rain room guide. New Mexico showed the corrected amount and date. A synthetic plan retained a sample city, personal notes, vendor, quote, keyboard-entered comparison notes, budget remainder and checklist progress after reload. The sample was removed. Low contrast against some inherited hero images prompted the follow-up CSS. Comparison fields now save on input as well as on change. The preview-only responsive-review path presents the hosted pages at 360 and 768 CSS pixels. It is absent from the production build and sitemap. Use the current PR status for the latest candidate.

## December 13 artwork update

This supersedes the common-card rule above. The build now chooses the visible lead image in the article or banner. It must never use a logo, an unrelated tile or the first image after the closing main tag. Social tags use that artwork only when it is landscape and at least 600 by 315 pixels. Otherwise the 1200 by 630 brand card remains. Run both build contexts, smoke.mjs and release-tests.mjs, then run python3 audit.py against production output. Verify dimensions against physical assets when adding images.

- The ten engagement WebPs preserve the source dimensions from marriages_in_my_city_ADDONSFINAL_MERGED_MATT_READY.zip. They replace the three former placeholders in rendered pages and illustrate relevant editorial questions.
- The Napa vineyard WebP from MIMC_Extracted_State_City_Assets.zip belongs on California and Napa. Sacramento retains its own file. Inspect the mapping before adding future cities.
- The five home scenes and two brand details from marriages_in_my_city_launch_ready_v1_asset_mapped.zip are topic illustrations. Wendy consultation comes from real-wendy-canon-3.webp in the original real batch export. Sheet fragments with partial labels or unrelated frames have been excluded.
- artwork.mjs owns the selection rules. Update image-sizes.json and the associated tests before changing a source. No claim of unique artwork for every geography, external image selection by search engines, field performance or confirmed indexing.
