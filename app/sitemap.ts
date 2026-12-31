import type { MetadataRoute } from "next"
import { getInitialProjectItems } from "@/lib/projects/data"

function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (configured) return configured.replace(/\/$/, "")
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return "http://localhost:3000"
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl()
  const now = new Date()

  const staticRoutes = [
    "",
    "/about",
    "/projects",
    "/experience",
    "/education",
    "/skills",
    "/awards",
    "/cv",
  ]

  const projectRoutes = getInitialProjectItems()
    .map((p) => p.slug)
    .filter(Boolean)
    .map((slug) => `/projects/${slug}`)

  const uniqueRoutes = Array.from(new Set([...staticRoutes, ...projectRoutes]))

  return uniqueRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route.startsWith("/projects/") ? 0.7 : 0.8,
  }))
}
