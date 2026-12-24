# Phase 2 — RACHKFC Admin Dashboard

## What Phase 2 adds

- A Decap CMS control panel at `/admin/`.
- Structured editor forms for all Phase 1 content categories: Site & Navigation, Annual Motto, People, Community, Future, Events, Projects, Leadership, Gallery, Contact and Membership.
- Bilingual English / Traditional Chinese fields.
- Editorial workflow: save a draft, submit it for review, then publish only after the administrator merges the Pull Request.
- Open Authoring for approved content editors who do not have write access to the Club's original repository.
- A Cloudflare Worker OAuth proxy source with a GitHub username allowlist.

The current public website is not changed by this branch. The panel becomes reachable after the Phase 1 + Phase 2 PR is merged and GitHub Pages deploys it.

## Zero-cost architecture

| Part | Service | Planned plan |
|---|---|---|
| Website and public repository | GitHub Pages + public GitHub repository | Free |
| Content editor interface | Decap CMS 3.20.0 (open source) | Free |
| Login bridge | Cloudflare Workers | Free |
| Review and approval | GitHub Pull Requests | Free for this public repository |

No Decap Turbo subscription, paid domain, paid database, or Netlify add-on is part of this design. Cloudflare documents 100,000 Worker requests per day on its Free plan; this worker is used for sign-in only. Free-tier limits and availability can change, so keep the account on the Free plan and do not upgrade.

## Roles

### Administrator

The repository owner (`jameshky`) is the administrator. The owner has write/admin access to the original repository and is responsible for reviewing and merging PRs.

### Content Editor

A content editor:
- Must have a GitHub account.
- Must be explicitly added to the Worker variable `ALLOWED_GITHUB_USERS`.
- Must **not** be granted Write access to the original repository.
- Uses Decap Open Authoring to prepare changes in their own fork and submit a PR.
- Cannot publish to the official website. Publication happens only when the administrator merges the PR into `main`.

Open Authoring is not a private invitation system by itself; the Worker allowlist is what limits who can log into this CMS.

## Current access settings

The Worker source is configured to start with this allowlist:

```text
jameshky
```

This means only the administrator can log in at first. To add an editor later, change the Cloudflare plain-text variable to a comma-separated list, for example:

```text
jameshky,editor-github-handle
```

Remove a username from the list when their editing access should end.

## One-time setup still required

These steps need the Club owner to sign in to their own GitHub and Cloudflare accounts. They cannot be completed by committing files to the repository, and no credentials should be sent in chat.

### A. Deploy the free OAuth Worker

Follow the exact guide in [cloudflare/decap-oauth/README.md](../cloudflare/decap-oauth/README.md).

1. Create a Cloudflare account (or sign in) and stay on Workers Free.
2. Create a Worker named `rachkfc-decap-oauth`.
3. Paste `cloudflare/decap-oauth/worker.js` into the Worker editor and deploy once to obtain its `workers.dev` URL.
4. Create a GitHub OAuth App with that Worker URL as the Homepage URL and `/callback` as its callback path.
5. Put the Client ID and Client Secret into the Worker as secrets named `GITHUB_OAUTH_ID` and `GITHUB_OAUTH_SECRET`. Keep the Client Secret secret.
6. Set plain-text Worker variables:
   - `ALLOWED_ORIGIN=https://jameshky.github.io`
   - `ALLOWED_GITHUB_USERS=jameshky`
7. Deploy the Worker again.

### B. Connect the CMS to the Worker

In `admin/config.yml`, replace:

```yaml
base_url: "https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev"
```

with the actual Worker URL, then commit that change. The repository does not contain any OAuth secret.

### C. Protect the publication branch

The repository's `main` branch was checked during Phase 2 and did **not** yet have branch protection enabled.

After the PR is merged, open the repository's **Settings → Branches → Add branch protection rule** and set the branch name pattern to:

```text
main
```

Enable:
- Require a pull request before merging.
- Do not allow bypassing the above settings.
- Block force pushes and branch deletion.

Do not require an approving-review count for now: there is one administrator at the start, and GitHub does not allow an author to approve their own PR. The administrator's review happens in the PR before merging. When the Club later has a second trusted administrator, a required approval can be added.

GitHub confirms protected branches are available to public repositories on GitHub Free.

## How to use the CMS

After the PR is merged, Cloudflare Worker is deployed, and `base_url` is updated:

1. Visit `https://jameshky.github.io/rachkfc-website/admin/`.
2. Sign in with the GitHub account on the allowlist.
3. Choose a collection and edit the English and Traditional Chinese fields.
4. Save as a draft or submit it for review.
5. The administrator checks the proposed content and images in the Pull Request.
6. The administrator merges the PR. GitHub Pages then publishes the change from `main`.

## Important content notes

- The Events, Projects, Leadership and Gallery collections are ready for records, but no real event, officer, project or gallery records have been invented.
- The homepage already reads the Site translations and People / Community / Future pillar files from JSON. The remaining records are structured and editable in the CMS; their public-facing display components should be connected in a later frontend integration step before they are presented as published site content.
- Public email, phone and postal address remain blank until the Club confirms them.
- The donation route remains Linktree and is labelled 2025 in the current data. Confirm validity before promoting it as current.
- Only upload photos and media that the Club has permission to publish.
