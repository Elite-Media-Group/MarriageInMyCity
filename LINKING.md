# Editorial and local discovery inventory

Run `node build.mjs --inventory` when a relationship changes, review `link-inventory.tsv`, then run `node build.mjs && node smoke.mjs && node release-tests.mjs && python3 audit.py`. The ordinary build compares the ledger with links extracted from the actual rendered main content. The ledger stays outside the Netlify publish directory.

Each row includes the page ID, title, subject, related geographic destinations, relevant vendor categories, stage, intent, commercial context, live body links to reading, geographic pages referring to this guide, editorial referrals, body inbound count and sitemap inclusion. Blank categories mean no particular service was assigned. A link from a local guide indicates relevance to a planning decision. It does not establish jurisdiction. The national modules identify their scope and leave official instructions and verification dates with the local sources.

## Current graph

- 51 state and district guides, 300 city articles and 500 county guides remain part of the existing 1,176-guide editorial target.
- 13 additional city workspaces are navigation tools. 313 city vendor pages each use a different booking question. The 31 category selections on each are filters on that page. No search combination is a sitemap destination.
- 369 other editorial, planning and specialty pages are classified. All 100 destination guides have explicit state assignments in travel-states.json. The 12 remaining routes are navigation, tools or corporate pages.
- At review there were zero orphaned indexable guides and zero missing internal destinations or fragments. No external crawl, third-party coverage or search indexing is inferred. The source checks for Hilo, Kailua-Kona and Stowe used official directory search excerpts because full page retrieval was unavailable.

## Maintaining the connections

- flow.mjs owns the category list and city hierarchy. editorial.mjs owns the supporting articles per category, destination relationships, editorial links and conditional reading modules. inventory.mjs checks routes, eligible editorial discovery, county resources, reciprocal city navigation and the full category matrix. Update the local questions in vendor-notes.json and city-workspaces.json when source guidance changes.
- A new category needs a unique stable ID, a search term and supporting articles. All category options share the same city workspace. Link deeply with the category ID and leave searches out of the index. Avoid copying a provider listing into editorial content.
- Use permitted aggregate search queries, local navigation and voluntary planning activity to decide where to research next. No new tracking, lead forms or sponsored ranking are enabled. Never send personal notes or proposal details to analytics.

## Remaining gaps

- Research full city guides for the 13 locations listed in city-workspaces.json before reconsidering their indexing. Commission regional and city photography beyond the original five state sets. Existing generic wedding photography is decorative.
- Expand the 11 legacy specialty guides beyond the new individual booking examples. They retain shared inherited sections and remain excluded from the sitemap. Recheck the original state, county and city guidance with the offices periodically. The new booking questions rely on the dates shown beside their original sources.
- Review live external links, field performance, accessibility on additional devices and search coverage as listed in RELEASE-AUDIT.md. No Search Console data was used here.
- The owner held Google Places pending Matt’s budget review. Both build and function require production context, MIMC_ENABLE_PLACES and MIMC_PLACES_BUDGET_APPROVED set to true. The function alone also requires GOOGLE_MAPS_API_KEY. Keep those gates closed pending authorization, restricted credentials, quotas and cost controls. Then rebuild and check real results against the active Google Maps terms before launch of paid search. Only explicit search or refresh actions should call Places. Provider details stay in memory. The device folder stores place IDs and user-created data. Manual Maps links are separately validated.
