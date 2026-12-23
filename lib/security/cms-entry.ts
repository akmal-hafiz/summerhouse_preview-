/** The CMS has one front door: the website's sign-in. These rules decide who is sent there and where they return. */

/** Pages that must open without a session: a forgotten password, the reset link from the email, sign-out, and the first admin of a new database. */
const OPEN_CMS_PAGES = ["forgot", "reset", "verify", "logout", "logout-inactivity", "create-first-user"];

export function isCmsPath(path: string): boolean {
  return /^\/admin(?:[/?#]|$)/.test(path);
}

/**
 * True while the cookie is a CMS token that has not expired. The signature is NOT checked here: this only picks which
 * page to open, and Payload still verifies the session itself.
 */
function hasUnexpiredToken(token: string | undefined, nowSeconds: number): boolean {
  try {
    const { exp } = JSON.parse(atob((token ?? "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: unknown };
    return typeof exp === "number" && exp > nowSeconds;
  } catch {
    return false;
  }
}

/** Where a visitor to the CMS without a session goes, as a path on this site; null when the CMS page should open. */
export function cmsSignInPath(url: { pathname: string; search: string }, token: string | undefined, nowSeconds = Date.now() / 1000): string | null {
  if (!isCmsPath(url.pathname) || hasUnexpiredToken(token, nowSeconds)) return null;
  const page = url.pathname.split("/")[2] ?? "";
  if (OPEN_CMS_PAGES.includes(page)) return null;
  // Payload's own login page names the page the admin came from.
  const asked = page === "login" ? new URLSearchParams(url.search).get("redirect") ?? "" : `${url.pathname}${url.search}`;
  const target = isCmsPath(asked) && !asked.startsWith("/admin/login") ? asked : "/admin";
  return `/?${new URLSearchParams({ auth: "login", redirect: target })}`;
}

/** The page to open after signing in: always a path on this site, "/" for anything else. */
export function safeRedirectTarget(value: string | null): string {
  const candidate = value?.trim();
  if (!candidate || candidate === "/") return "/";
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return "/";
  if (/[\u0000-\u001F\u007F]/.test(candidate)) return "/";

  try {
    const origin = typeof window === "undefined" ? "http://localhost" : window.location.origin;
    const parsed = new URL(candidate, origin);
    // "/x/..//evil.test" keeps this origin but normalises to "//evil.test", which a router reads as another site.
    if (parsed.origin !== origin || parsed.pathname.startsWith("//")) return "/";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}
