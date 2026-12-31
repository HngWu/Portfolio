"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import type { ArchitectureTextOutlineRow } from "@/types/skills-architecture"

interface ArchitectureTextViewProps {
  rows: ArchitectureTextOutlineRow[]
  selectedNodeId: string | null
  onSelectNode: (nodeId: string) => void
}

export function ArchitectureTextView({
  rows,
  selectedNodeId,
  onSelectNode,
}: ArchitectureTextViewProps) {
  if (rows.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-xs font-mono text-white/50">
        No components match the current filters.
      </div>
    )
  }

  return (
    <div
      className="h-full w-full overflow-y-auto bg-[#0a0c11] p-3 sm:p-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] space-y-4 sm:space-y-5 scrollbar-custom"
      role="region"
      aria-label="Architecture Decisions Outline"
    >
      <div className="mx-auto max-w-5xl xl:max-w-6xl 2xl:max-w-7xl space-y-4 sm:space-y-5">
        {rows.map((row) => {
          const accentVar = `var(${row.accentToken})`
          return (
            <section
              key={row.layerId}
              aria-labelledby={`outline-layer-${row.layerId}`}
              className="overflow-hidden rounded-2xl border border-white/10 bg-[#101218]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: accentVar }}
                    aria-hidden="true"
                  />
                  <h2
                    id={`outline-layer-${row.layerId}`}
                    className="text-sm font-semibold text-white"
                  >
                    {row.layerLabel}
                  </h2>
                  <span className="text-xs text-white/45 hidden sm:inline truncate">
                    {row.layerTagline}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-white/45 tabular-nums shrink-0">
                  {row.nodes.length} {row.nodes.length === 1 ? "component" : "components"}
                </span>
              </div>

              {/* Mobile Stacked Decision Cards (zero horizontal scroll on < md) */}
              <div className="divide-y divide-white/[0.06] md:hidden">
                {row.nodes.map(({ node, skills, upstream, downstream }) => {
                  const isSelected = selectedNodeId === node.id
                  return (
                    <div
                      key={node.id}
                      className={cn(
                        "p-3.5 space-y-2 transition-colors",
                        isSelected && "bg-lume-secondary/10"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectNode(node.id)}
                          className="text-left text-sm font-semibold text-white hover:text-lume-secondary cursor-pointer"
                        >
                          {node.label}
                        </button>
                        <span className="text-[10px] font-mono text-white/45 whitespace-nowrap tabular-nums">
                          {upstream.length} in · {downstream.length} out
                        </span>
                      </div>
                      <div className="text-[10px] font-mono uppercase text-white/40">
                        {node.kind}
                        {node.metricsNote ? ` · ${node.metricsNote}` : ""}
                      </div>
                      <p className="text-xs leading-relaxed text-white/80">
                        {node.judgment.decision}
                      </p>
                      <p className="text-[11.5px] leading-relaxed text-white/55">
                        <span className="font-mono uppercase text-[9.5px] text-amber-300/80 mr-1.5">
                          Trade-off:
                        </span>
                        {node.judgment.tradeoffs[0]}
                      </p>
                      {skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {skills.map((s) => (
                            <span
                              key={s.id}
                              className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-mono text-white/75"
                            >
                              {s.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Desktop / Tablet Semantic Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[10px] font-mono uppercase tracking-wider text-white/40">
                      <th scope="col" className="px-4 py-2.5 font-medium">Component</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Architectural Decision</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Key Trade-off</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Skills</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Links</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {row.nodes.map(({ node, skills, upstream, downstream }) => {
                      const isSelected = selectedNodeId === node.id
                      return (
                        <tr
                          key={node.id}
                          className={cn(
                            "transition-colors",
                            isSelected ? "bg-lume-secondary/10" : "hover:bg-white/[0.03]"
                          )}
                        >
                          <td className="px-4 py-3 align-top whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onSelectNode(node.id)}
                              className="font-semibold text-white hover:text-lume-secondary underline-offset-4 hover:underline text-left cursor-pointer"
                            >
                              {node.label}
                            </button>
                            <div className="text-[10px] font-mono text-white/40 mt-0.5 uppercase">
                              {node.kind}
                              {node.metricsNote ? ` · ${node.metricsNote}` : ""}
                            </div>
                          </td>
                          <td className="px-4 py-3 align-top text-white/80 max-w-[300px] leading-relaxed">
                            {node.judgment.decision}
                          </td>
                          <td className="px-4 py-3 align-top text-white/55 max-w-[240px] leading-relaxed">
                            {node.judgment.tradeoffs[0]}
                          </td>
                          <td className="px-4 py-3 align-top">
                            <div className="flex flex-wrap gap-1 max-w-[200px]">
                              {skills.map((s) => (
                                <span
                                  key={s.id}
                                  className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-mono text-white/75"
                                >
                                  {s.name}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3 align-top text-[10.5px] font-mono text-white/55 whitespace-nowrap tabular-nums">
                            {upstream.length} in · {downstream.length} out
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
