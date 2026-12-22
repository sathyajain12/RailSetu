/**
 * Where to send someone after they log in, taken from `?next=` in the URL.
 *
 * The URL is untrusted: a link like /login?next=https://evil.example would otherwise send a
 * freshly logged-in visitor to another site. So only paths on this site are allowed:
 * they must start with one "/" (a "//" start means another site too).
 */
export function safeNextPath(value: string | string[] | undefined | null, fallback = "/"): string {
  const next = Array.isArray(value) ? value[0] : value;
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
