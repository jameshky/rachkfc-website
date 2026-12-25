# RACHKFC Official Website

Static bilingual website for the Rotaract Club of Hong Kong Financial Centre.

## Files
- `index.html` — homepage, opening animation, navigation and site sections.
- `contact.html` — dedicated bilingual contact page, membership enquiries, partnership enquiries, donation information and social channels.
- `site-content.js` — shared editable annual motto and official links.

## Preview locally
Keep all three files in the same folder and open `index.html` in a browser. The homepage and contact page link to each other.

## Updating public links
Edit `site-content.js` and update the `links` values. Current verified destinations:
- Instagram: `https://www.instagram.com/rachkfc/`
- LinkedIn: `https://hk.linkedin.com/company/rotaracthkfc`
- Linktree hub: `https://linktr.ee/rachkfc`

The Linktree profile currently lists `RACHKFC Membership Form` and `RACHKFC 2025 Donation Form`, but its public page preview does not show their individual destination URLs. The corresponding buttons temporarily open the official Linktree. The donation form is labelled 2025 and should be confirmed with the Club before it is promoted as current. The direct Facebook page URL also needs to be confirmed; its button temporarily opens Linktree.

## Updating annual content
Edit `annualYear` and `annualMotto` in `site-content.js` when the new Rotaract year is confirmed.

## Hosting
The project is static and can be hosted on GitHub Pages from the repository root. No server-side form handling or authenticated content-management backend is connected yet.


## Homepage updates
- Top-bar icons link directly to the Club's Instagram, Facebook and LinkedIn pages.
- Browser tab icon uses the Rotary Wheel.
- The People, Community and Future impact cards scroll to their own dedicated content sections. Their content areas are reserved for later updates through the planned CMS.
- The opening lock-up uses spacing measured against the supplied horizontal Club logo so the Rotary Wheel sits at the upper-right of the wordmark.


## Responsive interface notes
- The duplicated centre Rotary Wheel is hidden in portrait orientation and remains visible on desktop and landscape layouts.
- Decorative symbols in the impact and contact cards have been replaced with matching line-style SVG icons.


## Phone header alignment
- On portrait phones, the full Club wordmark is pinned to the left edge and social icons, language selector and menu are pinned to the right edge, leaving the centre intentionally empty.
- The independent centre Rotary Wheel remains visible on desktop and landscape layouts, and is hidden on portrait layouts.


## Structured content model (Phase 1)
- The editable bilingual content model lives in `content/`.
- Homepage translations and the People / Community / Future sections are loaded from JSON on the hosted site.
- The existing inline bilingual dictionary remains as an offline fallback for the standalone HTML preview.
- Events, Projects, Leadership, Gallery, Contact and Membership have defined JSON data files managed through the Admin Dashboard.
- Public homepage rendering reads Events, Projects, Leadership and Gallery from their JSON collections. Events and Projects appear only when their visibility is set to `published`; unpublished records remain out of the public site.
- Content will be submitted for review before it is merged to `main` and published by GitHub Pages.


## Admin Dashboard (Phase 2)

- CMS panel: `/admin/` (available after the Phase 1 + Phase 2 PR is merged and authentication is configured).
- Content editor: Decap CMS 3.20.0 with bilingual fields and editorial workflow.
- Authentication: self-hosted Cloudflare Worker OAuth proxy; no Decap Turbo subscription.
- Roles: repository owner is administrator; explicitly allowlisted GitHub accounts without original-repository write access submit content through Open Authoring.
- Publication: a draft is reviewed in a GitHub Pull Request and becomes public only after the administrator merges it into `main`.

See [Phase 2 Admin Dashboard setup](docs/phase-2-admin-setup.md) for the free setup steps. The Cloudflare Worker is source-only until the Club owner deploys it and creates the OAuth app; no credentials are stored in this repository.
