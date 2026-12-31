import * as React from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { ArchitectureExplorer } from "@/components/skills/architecture/ArchitectureExplorer"
import { getTilesByType } from "@/lib/db"
import { parseTileContent } from "@/lib/tiles/schemas"
import { AlertTriangle, ArrowLeft } from "lucide-react"

export const revalidate = 3600

export const metadata: Metadata = {
  title: "System Architecture & Skills | Full-Screen Map",
  description:
    "Full-screen interactive Figma-style architecture map documenting the engineering judgments and real stack behind this portfolio.",
}

export default async function SkillsPage() {
  const skillTiles = await getTilesByType("skill")
  const primaryTile = skillTiles[0]
  const parsed = primaryTile ? parseTileContent("skill", primaryTile.content) : null
  const dataset = parsed && parsed.ok ? parsed.data.architecture : undefined

  if (!dataset) {
    return (
      <main className="w-screen h-[100dvh] flex items-center justify-center bg-[#090b10] p-6">
        <div className="max-w-lg rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-amber-200 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            <span>Architecture payload unavailable</span>
          </div>
          <p className="text-sm text-amber-100/80 leading-relaxed">
            {parsed && !parsed.ok
              ? `Validation failed for the skill tile row: ${parsed.error}`
              : "The active database skill tile does not contain a validated v2 content.architecture dataset yet."}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-mono text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="w-screen h-[100dvh] relative overflow-hidden bg-[#0a0b10]">
      <React.Suspense
        fallback={
          <div className="w-full h-full flex items-center justify-center text-xs font-mono text-white/45">
            Loading architecture canvas...
          </div>
        }
      >
        <ArchitectureExplorer dataset={dataset} />
      </React.Suspense>

      {/* Semantic HTML fallback for crawlers / no-JS clients */}
      <noscript>
        <section className="p-8 space-y-4 text-white">
          <h1 className="text-xl font-bold">System Architecture &amp; Judgments</h1>
          {dataset.layers.map((layer) => (
            <div key={layer.id}>
              <h2 className="text-sm font-mono uppercase">{layer.label}</h2>
              <ul>
                {dataset.nodes
                  .filter((n) => n.layer === layer.id)
                  .map((n) => (
                    <li key={n.id}>
                      <strong>{n.label}</strong>: {n.judgment.decision} — {n.judgment.rationale}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </section>
      </noscript>
    </main>
  )
}
