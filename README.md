# Curse Free Studios — Website 2026

Official website for **Curse Free Studios**, an independent game studio making games for mobile and Roblox. We swore off curses. Then we made DAMN!

Live at: [www.cursefreestudios.com](https://www.cursefreestudios.com/)

---

## Pages

- `/` — Studio hub: DAMN! IP, Roblox games, community, about
- `/damn-nation/` — Full game page for DAMN! Nation (iOS/Android)
- `/games/carpet-cleaning-simulator/` — Scrubby’s Carpet Cleaning, formerly Carpet Cleaning Simulator
- `/games/drain-simulator/` — Water physics, tools, and cooperative cleanup
- `/games/fit-check/` — Avatar design, catalog purchases, and Style City
- `/privacy/` — Existing game privacy policy
- `/delete-account/` — Account deletion instructions

## Development

The site uses static HTML, one shared stylesheet, and a small shared JavaScript file. It has no runtime package dependencies. Use Node.js 22 and Python 3.9 or newer for validation. The build validates the site and prepares its public files in `dist/`; Vercel builds the stats function separately.

```sh
npm run dev    # http://127.0.0.1:4173
npm run sync   # Refresh asset versions and exact JSON-LD CSP hashes after editing
npm run check  # JavaScript syntax, links, assets, SEO metadata, sitemap, and CSP
npm test       # Stats API and gallery behavior
npm run build  # Run all checks/tests, then prepare public files in dist/
npm run health # Check the deployed homepage, stats API, security headers, and redirects
```

The local server serves the real stats endpoint and applies the Vercel browser security headers, except HTTPS-only settings. It binds only to loopback and does not serve development files. Stop it with Ctrl+C.

## Design and behavior

- The homepage offers separate mobile and Roblox routes, direct store links, real DAMN! Nation gameplay screenshots, a filterable Roblox collection, studio information, and both Discord communities.
- All six featured Roblox games are visible by default, with genre filters and persistent links for touch and keyboard users. Scrubby’s, Drain Simulator, and Fit Check have dedicated game pages and separate direct Play links. The full library remains accessible when JavaScript is disabled.
- Live stats are optional, fetched from the same-origin API, and never move cards while someone is browsing. Unavailable data falls back to “Free to play.” Refreshes pause in background tabs.
- The mobile menu and native screenshot dialog support keyboard dismissal and restore focus. The screenshot viewer supports previous/next controls, arrow keys, Home/End, and touch swipes; descriptive captions accompany every image. Reduced-motion preferences disable animations and smooth scrolling.
- Game artwork is served from `assets/images/` as optimized WebP. Original artwork remains in `uploads/`. Fonts and their licenses are local in `assets/fonts/`.
- Browsers load WOFF2 fonts (121,956 bytes combined), losslessly compressed from the retained TTF originals (327,720 bytes). Glyphs, character maps, horizontal metrics, and variable font axes were verified after conversion. No runtime font tooling or external font service is needed.
- A compact download bar stays in reach after the DAMN! Nation hero while visitors browse gameplay and screenshots.
- Studio copyright notices read 2027; third-party font license notices retain their original years.
- Edit page content in the relevant HTML file, shared styling in `assets/site.css`, and interactions in `assets/site.js`. Keep shared navigation/footer changes consistent across all seven pages. After formatting edited files, run `npm run sync` to refresh asset versions and JSON-LD hashes. Validation fails if either is stale.

## Search metadata

Canonical URLs, social URLs, robots.txt, and the sitemap use `https://www.cursefreestudios.com`. The homepage describes the studio in Organization JSON-LD. Game pages include VideoGame markup using real titles, platforms, descriptions, and official links. Roblox detail pages also include breadcrumbs. No ratings, reviews, or search-result guarantees are invented.

The three Roblox pages were checked against their official experience descriptions on December 28, 2026. The Carpet Cleaning and Fit Check pages retain their previous titles as alternate names. Page copy, artwork, FAQs, and links are available in the initial HTML, including without JavaScript.

Add new public pages to the sitemap when creating them. The validator discovers pages in the existing page directories and checks that each appears exactly once. Keep lastmod dates tied to substantive page changes.

## Browser security

`vercel.json` defines the enforced Content Security Policy, HTTPS transport policy, anti-framing, MIME-type protection, referrer policy, and restricted device permissions. Executable scripts, styles, fonts, images, and browser API calls use the site's own origin. Inert JSON-LD data blocks have exact CSP hashes; unrestricted inline scripts and eval remain prohibited. There are no inline event handlers, third-party embeds, analytics scripts, or client-side secrets. Trailer links open YouTube only when a visitor selects them.

The stats API accepts only GET/HEAD, calls a fixed Roblox endpoint with a timeout, validates numeric results, returns generic failures, and uses CDN caching for successful responses. It does not enable cross-origin browser access.

The public build excludes development scripts, tests, source configuration, and GitHub workflows. Legacy artwork URLs remain available. Production TLS, account access, firewall/rate-limit settings, and runtime updates remain deployment responsibilities. Verify final response headers after deploying; local preview does not establish production configuration or legal compliance.

References: [Vercel security headers](https://vercel.com/docs/cdn-security/security-headers), [MDN Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP).

## Games

| Game | Platform | Link |
|------|----------|-------|
| DAMN! Nation | iOS / Android | [App Store](https://apps.apple.com/us/app/damn-nation/id6695727121) / [Google Play](https://play.google.com/store/apps/details?id=com.cursefreestudios.damnnation) |
| DAMN! | PC (Steam wishlist) | [Steam](https://store.steampowered.com/app/1372650/DAMN/) |
| Carpet Cleaning Simulator | Roblox | [Play](https://www.roblox.com/games/124374448373637/Carpet-Cleaning-Simulator) |
| Drain Simulator | Roblox | [Play](https://www.roblox.com/games/90235969904609/Drain-Simulator) |
| Window Cleaning Simulator | Roblox | [Play](https://www.roblox.com/games/77239838599215/Window-Cleaning-Simulator) |
| Fit Check! Avatar Catalog Tycoon | Roblox | [Play](https://www.roblox.com/games/17015612954/Fit-Check-Avatar-Catalog-Tycoon) |
| Dress Maker Tycoon | Roblox | [Play](https://www.roblox.com/games/120459240368281/Dress-Maker-Tycoon) |
| Barber Tycoon | Roblox | [Play](https://www.roblox.com/games/102534103997064/Barber-Tycoon) |

## Socials

- Discord: [discord.gg/damn](https://discord.gg/damn)
- YouTube: [@DAMNondatube](https://www.youtube.com/@DAMNondatube)
- X: [@DAMNondaX](https://x.com/DAMNondaX/)
- Instagram: [@damnondagram](https://www.instagram.com/damnondagram)
- Facebook: [demonsatemyneighbors](https://www.facebook.com/demonsatemyneighbors)

## Structure

```
/
├── index.html              # Main hub page
├── damn-nation/
│   └── index.html          # DAMN! Nation game page
├── privacy/index.html      # Privacy policy
├── delete-account/index.html
├── assets/                 # Shared CSS/JS, fonts, optimized images
├── api/roblox-stats.js      # Vercel serverless stats proxy
├── games/                  # Three Roblox game pages
├── scripts/                # Preview, validation, metadata sync, public build
├── tests/                  # Stats API and gallery regression tests
├── .github/                # Required checks and action update configuration
├── uploads/                # Original artwork and brand assets
├── vercel.json             # Security headers and legacy redirects
├── robots.txt
└── sitemap.xml
```

## Deployment

Deployed on Vercel via the VYERSOFT GitHub org. Pushes to `main` trigger a deployment, and Vercel must pass `npm run build` before publishing it. A failed check or test stops the release and leaves the previous production deployment in place.

The `Site checks` GitHub workflow runs on pull requests and pushes to `main`, with read-only repository permissions and commit-pinned actions. Dependabot checks those action pins monthly. The required check name for branch protection is `Site validation`; GitHub Actions has app ID 15368. Contributors should open a branch and pull request, wait for the checks, and merge only when they pass.

The apex domain uses a permanent 308 redirect to `www.cursefreestudios.com`, configured in both Vercel's project-domain settings and `vercel.json`. The public `curse-free-website2026.vercel.app` alias also redirects to the preferred host. Each public `index.html` URL redirects to its canonical directory URL; query parameters are preserved. CI verifies these redirect definitions.

The published Vercel Firewall rule matches `/api/roblox-stats`, limits each IP to 100 requests per 60 seconds, and returns 429 when exceeded. This setting lives in Vercel, not in source code; verify it after moving the project to another account or hosting provider.

The `Production health` workflow checks the live homepage, stats API, security headers, and representative redirects hourly, at minute 17, and supports manual runs. Each failed check retries twice before the workflow fails. It runs with read-only repository permissions and no secrets. GitHub scheduled jobs can be delayed and public-repository schedules can be disabled after inactivity, so this is a lightweight health check rather than a guaranteed real-time monitoring service. Failures appear in Actions; enable GitHub Actions failure notifications for the account that owns the schedule. Keep Vercel owner alerts and spend notifications enabled as well.
