# RACHKFC Decap OAuth Worker (Free setup)

This folder contains the source for the GitHub OAuth bridge required by Decap CMS. It is designed for Cloudflare Workers Free and does not use Decap Turbo, Netlify Identity, a paid database, or a paid domain.

## Important status

The worker is **not deployed yet**. No GitHub OAuth client ID or secret is stored in this repository. Do not paste either secret into GitHub files or into chat.

## What it does

- Handles Decap's `/auth` and `/callback` popup routes.
- Uses a random, short-lived, HTTP-only, secure, SameSite=Lax state cookie to validate the OAuth callback.
- Exchanges the one-time GitHub code for an access token without logging it.
- Checks the signed-in GitHub username against `ALLOWED_GITHUB_USERS`.
- Sends the result only to the configured site origin (not a wildcard `postMessage` target).
- Starts with only `jameshky` on the allowlist. Future editors must be added explicitly.

## Files

- `worker.js` — Worker source to paste into the Cloudflare dashboard.
- `wrangler.toml` — Optional deployment configuration for later CLI use.

## Setup steps (no paid plan)

1. Create/sign in to a Cloudflare account and stay on the **Workers Free** plan. Do not upgrade or add a paid Workers subscription.
2. In **Workers & Pages**, create a Worker named `rachkfc-decap-oauth`.
3. Paste the complete contents of `worker.js` into the Worker editor and deploy it. Enable the free `workers.dev` subdomain if Cloudflare asks.
4. Copy the resulting Worker URL. It will look like `https://rachkfc-decap-oauth.YOUR-SUBDOMAIN.workers.dev`.
5. In GitHub (signed in as the repository owner), open **Settings → Developer settings → OAuth Apps → New OAuth App**:
   - Application name: `RACHKFC Website CMS`
   - Homepage URL: the Worker URL from step 4
   - Authorization callback URL: the Worker URL followed by `/callback`
   - Register it and copy its Client ID. Generate a Client Secret.
6. In the Cloudflare Worker, open **Settings → Variables and Secrets**:
   - Add secret `GITHUB_OAUTH_ID` and paste the Client ID.
   - Add secret `GITHUB_OAUTH_SECRET` and paste the Client Secret.
   - Add plain-text variable `ALLOWED_ORIGIN` = `https://jameshky.github.io`.
   - Add plain-text variable `ALLOWED_GITHUB_USERS` = `jameshky`.
   - Deploy the Worker again.
7. Update `admin/config.yml`: replace `https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev` in `backend.base_url` with the exact Worker URL from step 4.
8. Test the Worker by visiting its root URL. It should show `RACHKFC Decap OAuth proxy is ready.`.

## Adding a content editor later

1. Ask the editor for their exact GitHub username.
2. Add that username to the comma-separated `ALLOWED_GITHUB_USERS` variable (for example `jameshky,editor-handle`).
3. Do **not** add the editor as a collaborator with Write access to the original repository. They should use Decap's Open Authoring flow and submit changes from their own fork.
4. The Club administrator reviews and merges approved PRs.

## Admin and editor permissions

- **Administrator:** `jameshky` owns the repository and can review/merge PRs.
- **Content Editor:** an explicitly allowlisted GitHub account without write access to the original repository. The CMS uses Open Authoring so the editor can prepare changes in a fork and submit a PR.
- Only a PR merged into `main` is published by GitHub Pages.

The OAuth allowlist controls who can log into the CMS. GitHub repository permissions control who can write to the original repository. Keep both controls in place.

## Free-tier note

Cloudflare documents 100,000 Workers requests per day on its Free plan. This OAuth Worker is expected to be called only for sign-in, not for normal website page views. Quotas can change; check Cloudflare's official limits before deployment. No payment is needed for the planned Free-tier setup. Do not select a paid plan.

## Security notes

- Keep `GITHUB_OAUTH_SECRET` as a Cloudflare **Secret**, never a plain-text variable.
- Do not commit credentials, access tokens, `.dev.vars`, or local `.env` files.
- If an editor leaves the Club, remove their username from `ALLOWED_GITHUB_USERS`.
- Revoke the OAuth app's access or rotate the Client Secret if a credential is exposed.
