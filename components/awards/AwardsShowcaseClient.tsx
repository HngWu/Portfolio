"use client"

import * as React from "react"
import Link from "next/link"
import { Award, ShieldCheck, ExternalLink, FileCheck2, Sparkles } from "lucide-react"
import { GlassCard } from "@/components/ui/GlassCard"
import { useViewModeStore } from "@/store/useViewModeStore"
import type { ParsedAward } from "@/lib/content/portfolio"
import { VAULT_DOCUMENTS, type VaultDocument } from "@/lib/cv/documents"

interface AwardsShowcaseClientProps {
  awards: ParsedAward[]
}

function matchVaultDocument(awardName: string): VaultDocument | undefined {
  const lower = awardName.toLowerCase()
  if (lower.includes("worldskills") || lower.includes("world skills")) {
    return VAULT_DOCUMENTS.find((d) => d.id === "world-skills-cert")
  }
  if (lower.includes("ngee ann") || lower.includes("kongsi") || lower.includes("kong si")) {
    return VAULT_DOCUMENTS.find((d) => d.id === "ngee-ann-kong-si")
  }
  if (lower.includes("polyfintech") || lower.includes("hackathon")) {
    return VAULT_DOCUMENTS.find((d) => d.id === "polyfintech-hackathon")
  }
  if (lower.includes("director") || lower.includes("honour")) {
    return VAULT_DOCUMENTS.find((d) => d.id === "directors-list-2024-sem1")
  }
  if (lower.includes("appreciation")) {
    return VAULT_DOCUMENTS.find((d) => d.id === "certificates-of-appreciation")
  }
  if (lower.includes("testimonial") || lower.includes("dbs")) {
    return VAULT_DOCUMENTS.find((d) => d.id === "testimonial-tan-hng-wu")
  }
  return VAULT_DOCUMENTS.find((d) =>
    d.title.toLowerCase().includes(lower) || lower.includes(d.title.toLowerCase())
  )
}

export function AwardsShowcaseClient({ awards }: AwardsShowcaseClientProps) {
  const mode = useViewModeStore((s) => s.mode)
  const isDeepDive = mode === "deep"

  if (!awards || awards.length === 0) {
    return (
      <GlassCard className="p-8 sm:p-10 text-center flex flex-col items-center gap-4 border-white/10">
        <div className="p-3 rounded-2xl bg-mode-accent/10 border border-mode-accent/30 text-mode-accent-bright">
          <Award className="w-6 h-6" />
        </div>
        <div className="max-w-md space-y-1.5">
          <h2 className="text-lg font-display font-semibold text-white">
            Verified Certificates Live in the CV Vault
          </h2>
          <p className="text-xs sm:text-sm text-white/60 leading-relaxed">
            No standalone award tiles are currently published, or they are stored directly as signed credentials in the Document Vault.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/cv?doc=world-skills-cert"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-mode-accent/15 hover:bg-mode-accent/25 border border-mode-accent/35 text-xs font-mono font-semibold text-mode-accent-bright transition-colors"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>Open Credential Vault</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-mono text-white/75 hover:text-white transition-colors"
          >
            <span>Return Home</span>
          </Link>
        </div>
      </GlassCard>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Mode context banner & Vault quick-jump */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white/[0.02] border border-white/10 backdrop-blur-md">
        <div className="flex items-center gap-2.5 text-xs text-white/70">
          {isDeepDive ? (
            <>
              <ShieldCheck className="w-4 h-4 text-mode-accent-bright shrink-0" />
              <span className="font-mono">
                DEEP-DIVE VERIFICATION LEDGER · {awards.length} RECORD{awards.length === 1 ? "" : "S"} INDEXED
              </span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-mode-accent-bright shrink-0" />
              <span>
                Select any recognition below to inspect the signed PDF certificate inside the Document Vault.
              </span>
            </>
          )}
        </div>
        <Link
          href="/cv?doc=world-skills-cert"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-mode-accent-bright hover:underline shrink-0"
        >
          <span>Open Full Vault</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Recognition Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {awards.map((award, idx) => {
          const matchedDoc = matchVaultDocument(award.name)
          const vaultHref = matchedDoc ? `/cv?doc=${matchedDoc.id}` : "/cv"

          return (
            <GlassCard
              key={award.id || idx}
              className="p-6 border-l-2 border-l-mode-accent flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-medium text-white/95 font-display leading-snug">
                    {award.name}
                  </h2>
                  {matchedDoc?.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-mode-accent/15 border border-mode-accent/30 text-[10px] font-mono text-mode-accent-bright shrink-0 uppercase tracking-wider">
                      {matchedDoc.badge}
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm font-mono text-white/50 mt-1.5">
                  {award.issuer} · {award.date}
                </p>

                {award.desc && (
                  <p className="text-white/70 text-sm mt-3 leading-relaxed">
                    {award.desc}
                  </p>
                )}

                {isDeepDive && (
                  <div className="mt-4 pt-3.5 border-t border-white/10 grid grid-cols-2 gap-2 text-[11px] font-mono">
                    <div className="p-2 rounded-lg bg-black/25 border border-white/5">
                      <span className="block text-[9px] uppercase tracking-wider text-white/40">
                        Issuing Body
                      </span>
                      <span className="text-white/80 truncate block mt-0.5">
                        {award.issuer || "Verified Institution"}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-black/25 border border-white/5">
                      <span className="block text-[9px] uppercase tracking-wider text-white/40">
                        {matchedDoc ? "Vault Record" : "Award Cycle"}
                      </span>
                      <span className="text-white/80 truncate block mt-0.5">
                        {matchedDoc ? `${matchedDoc.format.toUpperCase()} · ${matchedDoc.sizeLabel}` : award.date}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-3">
                <span className="text-[11px] font-mono text-white/40 truncate">
                  {matchedDoc ? matchedDoc.filename : "Archival Record"}
                </span>
                <Link
                  href={vaultHref}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-mode-accent/15 border border-white/10 hover:border-mode-accent/35 text-xs font-mono text-white/80 hover:text-mode-accent-bright transition-colors shrink-0"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>{matchedDoc ? "Inspect Certificate" : "View in Vault"}</span>
                </Link>
              </div>
            </GlassCard>
          )
        })}
      </div>
    </div>
  )
}
