/**
 * Reject anything that did not come from a page on this origin.
 *
 * Browsers attach `Origin` to every POST and `Sec-Fetch-Site` to every
 * request, and neither can be forged by another site. A request carrying no
 * `Origin` at all (curl, a server-to-server call) is refused as well — the
 * only legitimate callers are the /manage UI and the storefront's own pages.
 *
 * Used by every admin-only route handler. RLS still protects the data if this
 * check is ever bypassed; it exists to stop a hostile page from making the
 * browser send an authenticated request in the first place.
 */
export function isSameOriginRequest(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") {
    return false;
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  if (parsed.host !== host) {
    return false;
  }

  // Behind a proxy the request URL can still say http:// while the browser
  // used https://. Trust x-forwarded-proto when the platform supplies it.
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    .trim();
  const requestProto = new URL(request.url).protocol.replace(":", "");

  return parsed.protocol === `${forwardedProto ?? requestProto}:`;
}
