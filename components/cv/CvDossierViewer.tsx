"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { useNavigationStore } from "@/store/useNavigationStore"
import { useViewModeStore } from "@/store/useViewModeStore"
import { CvHeaderBar } from "./CvHeaderBar"
import { CvFileExplorer } from "./CvFileExplorer"
import { CvPdfViewport } from "./CvPdfViewport"
import { DocxViewport } from "./viewers/DocxViewport"
import {
  VAULT_DOCUMENTS,
  VAULT_FOLDERS,
  type VaultDocument,
  type DocumentFolder,
} from "@/lib/cv/documents"
import type { PortfolioContent } from "@/lib/content/portfolio"

export interface CvDossierViewerProps {
  portfolio: PortfolioContent
  initialFolders?: DocumentFolder[]
  initialDocuments?: VaultDocument[]
}

export function CvDossierViewer({
  portfolio,
  initialFolders,
  initialDocuments,
}: CvDossierViewerProps) {
  const mode = useViewModeStore((state) => state.mode)
  const folders = initialFolders && initialFolders.length > 0 ? initialFolders : VAULT_FOLDERS
  const documents =
    initialDocuments && initialDocuments.length > 0 ? initialDocuments : VAULT_DOCUMENTS

  const searchParams = useSearchParams()
  const docParam = searchParams.get("doc")

  const [selectedDocId, setSelectedDocId] = React.useState<string>(
    () => (docParam && documents.some((d) => d.id === docParam) ? docParam : documents[0]?.id || "resume")
  )
  const [activeMobileTab, setActiveMobileTab] = React.useState<"explorer" | "document">("explorer")
  const [isFullscreen, setIsFullscreen] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement | null>(null)

  const activeDoc: VaultDocument =
    documents.find((d) => d.id === selectedDocId) || documents[0] || VAULT_DOCUMENTS[0]

  // Handle download if navigated with ?download=true
  React.useEffect(() => {
    if (searchParams.get("download") === "true") {
      const link = document.createElement("a")
      link.href = activeDoc.url
      link.download = activeDoc.filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      // Clean up URL without triggering re-render or reload
      const url = new URL(window.location.href)
      url.searchParams.delete("download")
      const newQuery = url.searchParams.toString()
      window.history.replaceState({}, "", url.pathname + (newQuery ? `?${newQuery}` : ""))
    }
  }, [searchParams, activeDoc.url, activeDoc.filename])

  // Report page load to transition system
  React.useEffect(() => {
    useNavigationStore.getState().reportPageLoaded("/cv")
  }, [])

  // Fullscreen change listener
  React.useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }, [])

  // Fullscreen toggle handler
  const handleToggleFullscreen = () => {
    if (!containerRef.current) return

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {})
    } else {
      document.exitFullscreen().catch(() => {})
    }
  }

  // Active file download trigger
  const handleDownload = () => {
    const link = document.createElement("a")
    link.href = activeDoc.url
    link.download = activeDoc.filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Direct print trigger
  const handlePrint = () => {
    if (activeDoc.format === "pdf") {
      window.open(activeDoc.url, "_blank")?.print()
    } else {
      window.print()
    }
  }

  const handleSelectDoc = (docId: string) => {
    setSelectedDocId(docId)
    // On mobile, automatically switch to document view when user selects a file
    setActiveMobileTab("document")
  }

  const renderActiveViewport = () => {
    switch (activeDoc.format) {
      case "docx":
        return <DocxViewport key={activeDoc.id} doc={activeDoc} />
      case "pdf":
      default:
        return <CvPdfViewport key={activeDoc.id} doc={activeDoc} />
    }
  }

  return (
    <div className="min-h-screen bg-black/40 backdrop-blur-[2px] text-white flex flex-col selection:bg-mode-accent/30 selection:text-white relative">
      {/* Ambient Mode Glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-mode-accent/[0.03] rounded-full blur-3xl pointer-events-none" />

      {/* Top Header */}
      <CvHeaderBar
        activeDoc={activeDoc}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onDownload={handleDownload}
        onPrint={handlePrint}
        activeMobileTab={activeMobileTab}
        onTabChange={setActiveMobileTab}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {/* Dual-Mode Context Strip (Quick-Pitch Executive Highlights vs Deep-Dive Credential Telemetry) */}
        <div className="mb-4 rounded-xl bg-white/[0.025] border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          {mode === "deep" ? (
            <>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-white/75">
                <span className="px-2 py-0.5 rounded bg-mode-accent/15 border border-mode-accent/30 text-mode-accent-bright uppercase tracking-wider text-[10px]">
                  Deep-Dive Inspector
                </span>
                <span className="text-white/90 font-medium">{activeDoc.filename}</span>
                <span className="text-white/30">·</span>
                <span className="text-white/60 uppercase">{activeDoc.format}</span>
                <span className="text-white/30">·</span>
                <span className="text-white/60">{activeDoc.sizeLabel}</span>
                {activeDoc.date && (
                  <>
                    <span className="text-white/30">·</span>
                    <span className="text-white/60">{activeDoc.date}</span>
                  </>
                )}
              </div>
              <span className="text-[11px] font-mono text-white/45">
                {documents.length} Indexed Artifacts
              </span>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 text-xs text-white/75">
                <span className="px-2 py-0.5 rounded bg-mode-accent/15 border border-mode-accent/30 text-mode-accent-bright font-mono uppercase tracking-wider text-[10px]">
                  Quick-Pitch
                </span>
                <span className="truncate">
                  {activeDoc.title} — {activeDoc.subtitle}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono">
                {documents.some((d) => d.id === "resume") && selectedDocId !== "resume" && (
                  <button
                    type="button"
                    onClick={() => handleSelectDoc("resume")}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-mode-accent/15 border border-white/10 hover:border-mode-accent/30 text-white/75 hover:text-mode-accent-bright transition-colors cursor-pointer"
                  >
                    Jump to Resume
                  </button>
                )}
                {documents.some((d) => d.id === "nyp-results") && selectedDocId !== "nyp-results" && (
                  <button
                    type="button"
                    onClick={() => handleSelectDoc("nyp-results")}
                    className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-mode-accent/15 border border-white/10 hover:border-mode-accent/30 text-white/75 hover:text-mode-accent-bright transition-colors cursor-pointer"
                  >
                    GPA 3.91 Transcript
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left Column: File Explorer (Desktop: always visible, Mobile: when explorer tab active) */}
          <div
            className={`md:col-span-4 lg:col-span-4 ${
              activeMobileTab === "explorer" ? "block" : "hidden md:block"
            }`}
          >
            <CvFileExplorer
              folders={folders}
              documents={documents}
              selectedDocId={selectedDocId}
              onSelectDoc={handleSelectDoc}
              contact={portfolio.contact}
              hero={portfolio.hero}
              candidateName={portfolio.candidateName}
            />
          </div>

          {/* Right Column: Dynamic Multi-Format Viewport (Desktop: always visible, Mobile: when document tab active) */}
          <div
            className={`md:col-span-8 lg:col-span-8 ${
              activeMobileTab === "document" ? "block" : "hidden md:block"
            }`}
          >
            <div
              ref={containerRef}
              className="w-full h-[calc(100vh-6.5rem)] min-h-[600px] rounded-2xl bg-white/[0.02] backdrop-blur-xl border border-white/10 flex flex-col overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.05)] relative"
            >
              {renderActiveViewport()}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default CvDossierViewer
