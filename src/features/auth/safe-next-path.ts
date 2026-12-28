const BASE = "http://internal.invalid";

/**
 * A same-origin path for post-login redirects. The URL parser drops tabs and
 * newlines and collapses dot segments, so a plain prefix check is not enough.
 */
export function safeNextPath(value: unknown, fallback = "/dashboard") {
  if (typeof value !== "string" || !value.startsWith("/") || value.includes("\\")
    || /[\u0000-\u001f\u007f]/.test(value)) {
    return fallback;
  }
  const url = new URL(value, BASE);
  if (url.origin !== BASE || url.pathname.startsWith("//")) return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}
