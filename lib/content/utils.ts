import rawProjectsMeta from "@/data/projects.meta.json"

/**
 * Resolves a canonical project slug matching data/projects.meta.json when possible,
 * otherwise producing a clean hyphenated slug for admin-created projects.
 */
export function resolveProjectSlug(nameOrSlug: string): string {
  const normalized = nameOrSlug.toLowerCase().replace(/[^a-z0-9]+/g, "")
  if (normalized) {
    const metaMatch = rawProjectsMeta.projects.find((p) => {
      const candidates = [p.slug, p.id, p.name]
      return candidates.some(
        (c) => c.toLowerCase().replace(/[^a-z0-9]+/g, "") === normalized
      )
    })
    if (metaMatch) return metaMatch.slug
  }

  return nameOrSlug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

/**
 * Resolves a human candidate name while avoiding slogan/tagline marks (e.g. strings containing "·").
 */
export function resolveCandidateName(
  hero?: { mark?: string },
  candidateName?: string,
  fallback = "Tan Hng Wu"
): string {
  if (candidateName && candidateName.trim().length > 0) {
    return candidateName.trim()
  }
  const mark = hero?.mark?.trim()
  if (mark && !mark.includes("·") && mark.split(/\s+/).length <= 3) {
    return mark
  }
  return fallback
}
