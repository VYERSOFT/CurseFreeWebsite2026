# Curse Free Studios — Website 2026

Official website for **Curse Free Studios**, an independent game studio making games for mobile and Roblox. We swore off curses. Then we made DAMN!

Live at: [cursefreestudios.com](https://cursefreestudios.com)

---

## Pages

- `/` — Studio hub: DAMN! IP, Roblox games, community, about
- `/damn-nation/` — Full game page for DAMN! Nation (iOS/Android)
- `/privacy/` — Existing game privacy policy
- `/delete-account/` — Account deletion instructions

## Development

The site uses static HTML, one shared stylesheet, and a small shared JavaScript file. It has no runtime package dependencies or build step. Use Node.js 22 or newer and Python 3 for validation.

```sh
npm run dev    # http://127.0.0.1:4173
npm run check  # JavaScript syntax, local links, assets, anchors, and markup
npm test       # Stats API contract and failure handling
```

The local server serves the real stats endpoint and applies the Vercel browser security headers, except HTTPS-only settings. It binds only to loopback and does not serve development files. Stop it with Ctrl+C.

## Design and behavior

- The homepage offers separate mobile and Roblox routes, direct store links, real DAMN! Nation gameplay screenshots, a filterable Roblox collection, studio information, and both Discord communities.
- All eight Roblox games are visible by default, with genre filters and persistent Play labels for touch and keyboard users. The full library remains accessible when JavaScript is disabled.
- Live stats are optional, fetched from the same-origin API, and never move cards while someone is browsing. Unavailable data falls back to “Free to play.” Refreshes pause in background tabs.
- The mobile menu and native screenshot dialog support keyboard dismissal and restore focus. The screenshot viewer supports previous/next controls, arrow keys, Home/End, and touch swipes; descriptive captions accompany every image. Reduced-motion preferences disable animations and smooth scrolling.
- Game artwork is served from `assets/images/` as optimized WebP. Original artwork remains in `uploads/`. Fonts and their licenses are local in `assets/fonts/`.
- A compact download bar stays in reach after the DAMN! Nation hero while visitors browse gameplay and screenshots.
- Studio copyright notices read 2027; third-party font license notices retain their original years.
- Edit page content in the relevant HTML file, shared styling in `assets/site.css`, and interactions in `assets/site.js`. Keep shared navigation/footer changes consistent across all four pages. After changing CSS or JavaScript, refresh its `?v=` query in all four pages (the first ten SHA-256 characters of the file) so returning visitors receive the new release immediately.

## Browser security

`vercel.json` defines the enforced Content Security Policy, HTTPS transport policy, anti-framing, MIME-type protection, referrer policy, and restricted device permissions. All scripts, styles, fonts, images, and browser API calls use the site's own origin. There are no inline event handlers, third-party embeds, analytics scripts, or client-side secrets. Trailer links open YouTube only when a visitor selects them.

The stats API accepts only GET/HEAD, calls a fixed Roblox endpoint with a timeout, validates numeric results, returns generic failures, and uses CDN caching for successful responses. It does not enable cross-origin browser access.

These are application-level protections. Production TLS, account access, firewall/rate-limit settings, and dependency/runtime updates remain deployment responsibilities. Verify the final response headers after deploying; local preview does not establish production configuration or legal compliance.

References: [Vercel security headers](https://vercel.com/docs/cdn-security/security-headers), [MDN Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP).

## Games

| Game | Platform | Link |
|------|----------|-------|
| DAMN! Nation | iOS / Android | [App Store](https://apps.apple.com/us/app/damn-nation/id6695727121) / [Google Play](https://play.google.com/store/apps/details?id=com.cursefreestudios.damnnation) |
| DAMN! | PC (Steam wishlist) | [Steam](https://store.steampowered.com/app/1372650/DAMN/) |
| DARN! | Roblox | [Play](https://www.roblox.com/games/130082403089609/DARN) |
| Carpet Cleaning Simulator | Roblox | [Play](https://www.roblox.com/games/124374448373637/Carpet-Cleaning-Simulator) |
| Drain Simulator | Roblox | [Play](https://www.roblox.com/games/90235969904609/Drain-Simulator) |
| Window Cleaning Simulator | Roblox | [Play](https://www.roblox.com/games/77239838599215/Window-Cleaning-Simulator) |
| Fit Check! Avatar Catalog Tycoon | Roblox | [Play](https://www.roblox.com/games/17015612954/Fit-Check-Avatar-Catalog-Tycoon) |
| Chop Tycoon: Titan Attack | Roblox | [Play](https://www.roblox.com/games/139157826076327/Chop-Tycoon-Titan-Attack) |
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
├── scripts/                # Local preview and static validation
├── tests/                  # Stats API regression tests
├── uploads/                # Original artwork and brand assets
├── vercel.json             # Security headers and legacy redirects
├── robots.txt
└── sitemap.xml
```

## Deployment

Deployed on Vercel via the VYERSOFT GitHub org. Pushes to `main` deploy automatically.
