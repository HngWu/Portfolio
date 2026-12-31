const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"])

/**
 * Validates user/DB-supplied URLs before rendering them in href attributes or
 * window.open calls. Allows relative paths starting with "/" or "#" and
 * absolute URLs using http:, https:, mailto:, or tel: protocols.
 */
export function sanitizeHref(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== "string") return undefined
  const trimmed = raw.trim()
  if (!trimmed) return undefined

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed
  }
  if (trimmed.startsWith("#")) {
    return trimmed
  }

  try {
    const parsed = new URL(trimmed)
    if (ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return trimmed
    }
    return undefined
  } catch {
    return undefined
  }
}
