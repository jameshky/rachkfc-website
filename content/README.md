# RACHKFC Content Model

This directory contains the structured content source for the public website and the planned Admin Dashboard.

## Language convention
All visitor-facing text is stored in both `en` and `zh` properties. The site uses English as its default language and Traditional Chinese as the second language.

## Content files
- `site.json`: site metadata, navigation/page translations and public social URLs.
- `annual-motto.json`: editable Rotaract year and annual motto.
- `people.json`, `community.json`, `future.json`: the three homepage impact pillars and their future content blocks.
- `events.json`: upcoming and past events.
- `projects.json`: service projects and impact initiatives.
- `leadership.json`: annual board term, positions and officer records.
- `gallery.json`: photo albums and their image records.
- `contact.json`: public contact channels, social links and external forms.
- `membership.json`: bilingual membership introduction, application route, eligibility, benefits and FAQs.

## Publication process
The planned CMS will use a review-before-publish workflow. Content edits should be saved as drafts and submitted for approval before being merged into the public `main` branch. GitHub Pages publishes from `main`; draft content on the Phase 1 branch is not public.

## Safety and data quality
- Do not invent personal names, emails, phone numbers, member information, event dates or impact statistics.
- Direct membership and donation form URLs remain unconfirmed; the external Linktree hub is used until the Club supplies the direct URLs.
- The donation form is labelled 2025 and must be checked by the Club before it is promoted as current.
- Add only images the Club has permission to publish.
- Keep the data as valid JSON. Preserve the existing property names unless the CMS schema and frontend are updated together.

## Public display and publication rules
- Events and Projects are displayed on the homepage only when each record has `visibility: "published"`.
- Records marked `draft` remain stored in GitHub but are never rendered on the public homepage.
- Leadership officers are displayed from `leadership.json` in `sortOrder`; add only confirmed names, positions, biographies and portraits.
- Gallery albums and their photos are rendered from `gallery.json`; upload only photographs the Club has permission to publish.
- Empty collections are hidden from the public homepage. The site does not fabricate placeholder event, project, officer or gallery content.

## Adding events and projects
Add records to the `items` array with bilingual `title`, `summary`, date fields, image path and publication visibility. Keep new records as `draft` until reviewed and ready to publish.


## Admin Dashboard (Phase 2)

The Decap CMS control panel is configured in `admin/`. Each content category has a bilingual editor form. The GitHub-backed editorial workflow stores drafts on branches and requires an administrator to merge the resulting PR into `main` before publication.

For the free Cloudflare OAuth Worker setup and branch-protection instructions, see [Phase 2 Admin Dashboard setup](../docs/phase-2-admin-setup.md).

The `projects.json` item schema uses `partners` as a list of partner names. Content blocks support bilingual headings, body copy, images and captions.
