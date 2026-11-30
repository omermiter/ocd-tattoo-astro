# Security

## Reporting a problem
Message **@ocd_tattoo** on Instagram (see `public/.well-known/security.txt`). Please don't open a public issue for a vulnerability.

## How the site is protected
The site is static: no database, no server code, no logins on the public side. That removes most attack surface.

- **Content Security Policy** on every page (`scripts/add-csp.mjs`, runs in `npm run build`). Scripts run only if they are our own files or an inline script whose exact content was hashed at build time, so injected scripts do not run. Nothing can frame the site, plugins are off, and the contact form may only talk to our worker.
- **Contact worker** (`worker/src/index.ts`): accepts requests only from `https://ocdtattoo.com` (checked on the server, not just CORS), a hidden honeypot field drops bots, 5 requests/minute per visitor, size limits, JPEG-only attachments, plain-text email (no HTML), generic error messages.
- **Uploads** (`astro.config.mjs`): the build stops on oversized files or unsupported formats (no SVG, so no script-carrying images).
- **Secrets**: none in the repo (checked across history). The Resend key lives only in Cloudflare (`wrangler secret`). GitHub secret scanning and push protection are on.
- **Supply chain**: GitHub Actions are pinned to exact commits; Dependabot opens weekly update PRs (`.github/dependabot.yml`); workflows get the least permissions they need.
- **Admin**: edits happen in Pages CMS, which signs in with GitHub. Whoever has write access to this repo can change the site: keep GitHub two-factor authentication on, and only add collaborators you trust.

## Known limits
- GitHub Pages can't send HTTP security headers (HSTS, `frame-ancestors`, Permissions-Policy). The CSP covers most of that through a meta tag, and a small script hides the page if someone frames it. Putting Cloudflare in front of the domain (proxied) would add real headers and a long cache.
- `npm audit` still lists Astro 5 advisories whose fix needs Astro 7 (a major upgrade). They affect features this static site does not use (server islands, `define:vars`) and only the build machine, never visitors. Plan the upgrade when convenient.
