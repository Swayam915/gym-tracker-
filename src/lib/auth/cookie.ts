const PRIVATE_IPV4_RE = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.)/;

function extractHostname(hostHeader: string | null): string {
  if (!hostHeader) return "";
  const trimmed = hostHeader.trim().toLowerCase();
  if (trimmed.startsWith("[")) {
    const end = trimmed.indexOf("]");
    return end >= 0 ? trimmed.slice(0, end + 1) : trimmed;
  }
  return trimmed.split(":")[0] ?? "";
}

/**
 * Sets Secure only when the request arrived over HTTPS (or a real non-local production host),
 * so testing `npm start` on mobile over plain HTTP LAN IPs (e.g. http://192.168.x.x:3000) still stores cookies.
 */
export function shouldUseSecureCookie(
  hdrs: { get(name: string): string | null },
  nodeEnv = process.env.NODE_ENV,
  appUrl = process.env.APP_URL,
): boolean {
  if (nodeEnv !== "production") return false;
  if (appUrl?.startsWith("https://")) return true;
  const forwardedProto = hdrs.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  if (forwardedProto) return forwardedProto === "https";
  const forwarded = hdrs.get("forwarded");
  if (forwarded && /proto=(https|http)/i.test(forwarded)) {
    return /proto=https/i.test(forwarded);
  }
  const host = extractHostname(hdrs.get("host"));
  if (host === "localhost" || host === "[::1]" || host.endsWith(".local") || PRIVATE_IPV4_RE.test(host)) {
    return false;
  }
  const origin = hdrs.get("origin");
  if (origin) return origin.startsWith("https://");
  const referer = hdrs.get("referer");
  if (referer) return referer.startsWith("https://");
  return true;
}
