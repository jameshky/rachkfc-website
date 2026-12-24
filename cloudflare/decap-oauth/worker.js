/**
 * RACHKFC Decap CMS OAuth proxy for Cloudflare Workers.
 *
 * Required Worker secrets:
 *   GITHUB_OAUTH_ID
 *   GITHUB_OAUTH_SECRET
 *
 * Plain-text Worker variables:
 *   ALLOWED_ORIGIN=https://jameshky.github.io
 *   ALLOWED_GITHUB_USERS=jameshky
 *
 * Do not put OAuth credentials in this file or in Git.
 */
const COOKIE_NAME = "__Host-rachkfc-decap-state";
const STATE_TTL_SECONDS = 600;
const OAUTH_SCOPE = "public_repo read:user";

function securityHeaders(extra = {}) {
  return {
    "Cache-Control": "no-store",
    "Pragma": "no-cache",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    ...extra,
  };
}

function randomState() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function readCookie(request, name) {
  const cookieHeader = request.headers.get("Cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    const key = part.slice(0, separator).trim();
    if (key === name) return part.slice(separator + 1).trim();
  }
  return null;
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

function cookieHeader(value, maxAge) {
  return `${COOKIE_NAME}=${value}; Path=/; Max-Age=${maxAge}; Secure; HttpOnly; SameSite=Lax`;
}

function validateEnvironment(env) {
  if (!env.GITHUB_OAUTH_ID || !env.GITHUB_OAUTH_SECRET) {
    throw new Error("The GitHub OAuth secrets are not configured on this Worker.");
  }
  if (!env.ALLOWED_ORIGIN) {
    throw new Error("ALLOWED_ORIGIN is not configured on this Worker.");
  }
  const origin = new URL(env.ALLOWED_ORIGIN);
  if (origin.protocol !== "https:" || origin.origin !== env.ALLOWED_ORIGIN) {
    throw new Error("ALLOWED_ORIGIN must be an exact HTTPS origin, without a path.");
  }
  if (!env.ALLOWED_GITHUB_USERS) {
    throw new Error("ALLOWED_GITHUB_USERS is not configured; login is closed by default.");
  }
  return origin.origin;
}

function safeJsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function popupResponse(status, payload, targetOrigin, clearCookie = true) {
  const nonce = randomState();
  const message = `authorization:github:${status}:${JSON.stringify(payload)}`;
  const scriptMessage = safeJsonForScript(message);
  const scriptOrigin = safeJsonForScript(targetOrigin);
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>RACHKFC CMS Authorisation</title>
  <style>body{font:16px/1.5 system-ui,sans-serif;padding:2rem;color:#172334}main{max-width:32rem;margin:10vh auto}p{color:#5d6875}</style>
</head>
<body>
  <main>
    <h1>RACHKFC CMS</h1>
    <p id="status">Completing secure sign-in…</p>
  </main>
  <script nonce="${nonce}">
  (() => {
    const targetOrigin = ${scriptOrigin};
    const finalMessage = ${scriptMessage};
    const status = document.getElementById("status");
    if (!window.opener) {
      status.textContent = "The sign-in window is no longer connected. Close it and try again.";
      return;
    }
    const onMessage = (event) => {
      if (event.origin !== targetOrigin || event.source !== window.opener) return;
      if (event.data !== "authorizing:github") return;
      window.opener.postMessage(finalMessage, targetOrigin);
      window.removeEventListener("message", onMessage, false);
      status.textContent = ${status === "success" ? '"Sign-in complete. You may close this window."' : '"Sign-in could not be completed. Return to the CMS and check your access."'};
      window.setTimeout(() => window.close(), 500);
    };
    window.addEventListener("message", onMessage, false);
    window.opener.postMessage("authorizing:github", targetOrigin);
  })();
  </script>
</body>
</html>`;
  const headers = new Headers(securityHeaders({
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  }));
  if (clearCookie) headers.append("Set-Cookie", cookieHeader("", 0));
  return new Response(html, { status: 200, headers });
}

function plainResponse(message, status = 400) {
  return new Response(message, {
    status,
    headers: securityHeaders({ "Content-Type": "text/plain; charset=utf-8" }),
  });
}

async function handleAuth(request, env) {
  const url = new URL(request.url);
  if (url.searchParams.get("provider") !== "github") return plainResponse("Unsupported OAuth provider.", 400);

  const state = randomState();
  const redirectUri = `${url.origin}/callback`;
  const authorizationUrl = new URL("https://github.com/login/oauth/authorize");
  authorizationUrl.searchParams.set("client_id", env.GITHUB_OAUTH_ID);
  authorizationUrl.searchParams.set("redirect_uri", redirectUri);
  authorizationUrl.searchParams.set("scope", OAUTH_SCOPE);
  authorizationUrl.searchParams.set("state", state);

  return new Response(null, {
    status: 302,
    headers: securityHeaders({
      "Location": authorizationUrl.toString(),
      "Set-Cookie": cookieHeader(state, STATE_TTL_SECONDS),
    }),
  });
}

async function handleCallback(request, env, allowedOrigin) {
  const url = new URL(request.url);
  const expectedState = readCookie(request, COOKIE_NAME);
  const returnedState = url.searchParams.get("state");
  if (!expectedState || !returnedState || !constantTimeEqual(expectedState, returnedState)) {
    return plainResponse("OAuth state validation failed. Close this window and restart sign-in.", 403);
  }

  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    return popupResponse("failure", { error: "GitHub authorisation was cancelled or denied." }, allowedOrigin);
  }

  const code = url.searchParams.get("code");
  if (!code) return popupResponse("failure", { error: "GitHub did not return an authorisation code." }, allowedOrigin);

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: env.GITHUB_OAUTH_ID,
        client_secret: env.GITHUB_OAUTH_SECRET,
        code,
        redirect_uri: `${url.origin}/callback`,
      }).toString(),
    });
    if (!tokenResponse.ok) throw new Error("GitHub token exchange failed.");
    const tokenData = await tokenResponse.json();
    if (!tokenData.access_token) throw new Error("GitHub did not return an access token.");

    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        "Accept": "application/vnd.github+json",
        "Authorization": `Bearer ${tokenData.access_token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "RACHKFC-Decap-CMS",
      },
    });
    if (!userResponse.ok) throw new Error("Could not verify the GitHub account.");
    const user = await userResponse.json();
    const allowedUsers = env.ALLOWED_GITHUB_USERS
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);

    if (!user.login || !allowedUsers.includes(String(user.login).toLowerCase())) {
      return popupResponse("failure", {
        error: "This GitHub account is not on the RACHKFC CMS access list. Contact the Club administrator.",
      }, allowedOrigin);
    }

    return popupResponse("success", { token: tokenData.access_token }, allowedOrigin);
  } catch (error) {
    // Never log OAuth codes, access tokens, or secret values.
    return popupResponse("failure", {
      error: "Sign-in failed. Please return to the CMS and try again.",
    }, allowedOrigin);
  }
}

export default {
  async fetch(request, env) {
    if (request.method !== "GET") return plainResponse("Method not allowed.", 405);
    let allowedOrigin;
    try {
      allowedOrigin = validateEnvironment(env);
    } catch (error) {
      return plainResponse(error.message, 503);
    }

    const url = new URL(request.url);
    if (url.pathname === "/") {
      return new Response("RACHKFC Decap OAuth proxy is ready.", {
        status: 200,
        headers: securityHeaders({ "Content-Type": "text/plain; charset=utf-8" }),
      });
    }
    if (url.pathname === "/auth") return handleAuth(request, env);
    if (url.pathname === "/callback") return handleCallback(request, env, allowedOrigin);
    return plainResponse("Not found.", 404);
  },
};
