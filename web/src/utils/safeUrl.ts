/**
 * Allows only http:// and https:// URLs on anchor hrefs to prevent
 * javascript:, data:, or vbscript: XSS from legacy or untrusted records.
 */
export function safeHref(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}
