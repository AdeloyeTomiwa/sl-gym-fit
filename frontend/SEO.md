# Search, sharing and branded browser output

The canonical production origin is `https://slgymfit.alwaysdata.net`, configured in browser builds with `VITE_SITE_URL`. Canonical tags, crawler files and social metadata must use this same origin. If a custom domain is introduced later, update those sources together and redirect the old origin before requesting re-indexing.

Google Search Console ownership uses the public HTML verification file `google8e0e01c262f73b2c.html`. Keep this file deployed while the Search Console property remains active.

`SeoManager` applies a unique title, description and canonical URL per public route. It also supplies Open Graph and Twitter metadata, marks authenticated workspaces `noindex, nofollow`, and publishes `HealthClub` plus `LocalBusiness` JSON-LD for the Nigerian service area. The homepage additionally publishes `WebSite` structured data with `SL Gym/FIT` as the preferred site name and `SLGYMFIT` plus `SL Gym Fit` as alternatives. Public breadcrumbs provide internal links back to the home page. Visible navigation, calls to action, cards and footer links provide additional internal paths.

The public directory includes:

- `robots.txt`, excluding authenticated workspaces;
- `sitemap.xml`, containing indexable static public routes;
- `llms.txt`, describing authoritative public pages and data boundaries;
- a stable 256 by 256-pixel square branded favicon for search results and a 180-pixel Apple touch icon;
- a 1200 by 630-pixel branded social-sharing image.

Database-driven branch-detail URLs are intentionally excluded from the static sitemap until a deployment task generates them from the production database. Images used only beside visible brand text or as decorative artwork have empty alternative text so screen readers do not repeat adjacent content. Member photos use a named profile-picture container with initials fallback.

Production Vite builds explicitly disable source maps, split React Router from the shared application chunk and preserve route-level lazy chunks. Removed Vite starter assets are not copied into the output. React remains the application runtime and therefore cannot truthfully be removed from executable JavaScript; production builds minify it and expose neither the Vite development client nor unminified source files.

Before launch, verify the actual deployed origin, replace the configured origin everywhere if a different domain is purchased, submit `/sitemap.xml` to search engines and test social previews. Browser-console and visual checks remain part of final acceptance.
