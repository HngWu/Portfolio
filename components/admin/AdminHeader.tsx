"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAdminNavStore } from "@/store/useAdminNavStore"
import { Menu, Globe, ChevronRight, RefreshCw } from "lucide-react"
import { DatabaseToggle } from "@/components/admin/DatabaseToggle"
import { DatabaseSyncModal } from "@/components/admin/DatabaseSyncModal"

const SEGMENT_LABELS: Record<string, string> = {
  admin: "Admin",
  tiles: "Tiles",
  projects: "Projects",
  "detailed-items": "Detailed Items",
  transitions: "Transitions",
  vault: "Document Vault",
  users: "Admins",
  config: "Site Config",
  new: "New Entry",
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-/i

function formatSegmentLabel(seg: string, prevSeg?: string): string {
  if (SEGMENT_LABELS[seg]) return SEGMENT_LABELS[seg]
  if (UUID_REGEX.test(seg) || seg.length > 20) {
    if (prevSeg === "tiles") return "Edit Tile"
    if (prevSeg === "detailed-items") return "Edit Item"
    if (prevSeg === "users") return "Reset Key"
    return "Details"
  }
  return seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ")
}

export function AdminHeader() {
  const pathname = usePathname()
  const { toggleMobile } = useAdminNavStore()
  const [isSyncModalOpen, setIsSyncModalOpen] = React.useState(false)

  const breadcrumbs = React.useMemo(() => {
    const segments = pathname.split("/").filter(Boolean)
    if (segments.length <= 1) {
      return [{ label: "Overview", href: "/admin" }]
    }

    return segments.map((seg, idx) => {
      const href = "/" + segments.slice(0, idx + 1).join("/")
      const label = formatSegmentLabel(seg, segments[idx - 1])
      return { label, href }
    })
  }, [pathname])

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center justify-between gap-2 h-16 px-3 sm:px-6 lg:px-8 bg-[#0a0a0a]/85 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* Mobile Hamburger Menu */}
          <button
            type="button"
            onClick={toggleMobile}
            className="p-2 -ml-1 text-white/60 hover:text-white hover:bg-white/5 rounded-xl lg:hidden transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/50"
            aria-label="Toggle navigation menu"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>

          {/* Breadcrumb Navigation */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 sm:gap-1.5 text-xs font-mono min-w-0">
            <div className="hidden sm:flex items-center gap-1.5 text-white/40 shrink-0">
              <span>System</span>
              <ChevronRight className="size-3 text-white/20" aria-hidden="true" />
            </div>
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1
              return (
                <React.Fragment key={crumb.href}>
                  {idx > 0 && (
                    <ChevronRight
                      className="size-3 text-white/20 hidden sm:inline-block shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  {isLast ? (
                    <span className="text-white/90 font-medium truncate max-w-[110px] xs:max-w-[150px] sm:max-w-[220px]">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link
                      href={crumb.href}
                      className="hidden sm:inline-block text-white/50 hover:text-white transition-colors truncate max-w-[130px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/50 rounded"
                    >
                      {crumb.label}
                    </Link>
                  )}
                </React.Fragment>
              )
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Database Connection Selector */}
          <DatabaseToggle />

          {/* Database Synchronization Trigger */}
          <button
            type="button"
            onClick={() => setIsSyncModalOpen(true)}
            title="Synchronize SQLite and Supabase databases"
            aria-label="Open database synchronization dialog"
            className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-mono text-white/75 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all shadow-sm group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/50"
          >
            <RefreshCw
              className="size-3.5 text-white/55 group-hover:text-lume-primary group-hover:rotate-180 transition-transform duration-500"
              aria-hidden="true"
            />
            <span className="hidden md:inline">Sync</span>
          </button>

          {/* Live Site Preview Link */}
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open live site in new tab"
            className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 text-xs font-mono text-white/65 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/50"
          >
            <Globe className="size-3.5 text-lume-primary" aria-hidden="true" />
            <span className="hidden md:inline">Live Site</span>
            <span className="hidden md:inline text-[10px] text-white/35" aria-hidden="true">↗</span>
          </Link>

          {/* System Online Badge */}
          <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 bg-emerald-500/5 border border-emerald-500/20 rounded-xl text-[11px] font-mono text-emerald-400">
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
            <span>Active Session</span>
          </div>
        </div>
      </header>

      {/* Sync Modal Dialog rendered as sibling outside backdrop-blur header */}
      <DatabaseSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
      />
    </>
  )
}
