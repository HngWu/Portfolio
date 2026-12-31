"use client"

import * as React from "react"
import {
  Folder,
  FolderOpen,
  FileText,
  ShieldCheck,
  Search,
  X,
  ChevronDown,
  ChevronRight,
  Mail,
  Check,
  Github,
  Linkedin,
  Sparkles,
  Trophy,
  Award,
  Star,
  MapPin,
} from "lucide-react"
import type { VaultDocument, DocumentFolder } from "@/lib/cv/documents"
import { sanitizeHref } from "@/lib/utils/safe-url"
import { VAULT_FOLDERS } from "@/lib/cv/documents"
import { resolveCandidateName } from "@/lib/content/utils"
import type { ParsedContact, PortfolioContent } from "@/lib/content/portfolio"
import { useViewModeStore } from "@/store/useViewModeStore"

export interface CvFileExplorerProps {
  documents: VaultDocument[]
  folders?: DocumentFolder[]
  selectedDocId: string
  onSelectDoc: (id: string) => void
  contact?: ParsedContact
  hero?: PortfolioContent["hero"]
  candidateName?: string
}

export function CvFileExplorer({
  documents,
  folders,
  selectedDocId,
  onSelectDoc,
  contact,
  hero,
  candidateName,
}: CvFileExplorerProps) {
  const displayCandidateName = hero?.mark
    ? resolveCandidateName(hero, candidateName, candidateName || "Tan Hng Wu")
    : candidateName || "Software Engineer"
  const mode = useViewModeStore((state) => state.mode)
  const activeFolders = folders || VAULT_FOLDERS
  const [searchQuery, setSearchQuery] = React.useState("")
  const [expandedFolders, setExpandedFolders] = React.useState<Record<string, boolean>>({
    resume: true,
    hackathons: true,
    scholarships: true,
    honours: true,
    grades: true,
  })
  const [copied, setCopied] = React.useState(false)

  const toggleFolder = (folderId: string) => {
    setExpandedFolders((prev) => ({ ...prev, [folderId]: !prev[folderId] }))
  }

  const handleCopyEmail = () => {
    if (!contact?.email) return
    navigator.clipboard.writeText(contact.email)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Filter documents based on search
  const filteredDocs = React.useMemo(() => {
    if (!searchQuery.trim()) return documents
    const q = searchQuery.toLowerCase().trim()
    return documents.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.subtitle.toLowerCase().includes(q) ||
        d.filename.toLowerCase().includes(q) ||
        d.badge?.toLowerCase().includes(q) ||
        d.format.toLowerCase().includes(q)
    )
  }, [documents, searchQuery])

  const getFolderIcon = (iconType: DocumentFolder["iconType"]) => {
    switch (iconType) {
      case "resume":
        return <Sparkles className="w-3.5 h-3.5 text-mode-accent-bright" />
      case "hackathons":
        return <Trophy className="w-3.5 h-3.5 text-lume-primary" />
      case "scholarships":
        return <Award className="w-3.5 h-3.5 text-lume-warm" />
      case "honours":
        return <Star className="w-3.5 h-3.5 text-cyan-300" />
      case "grades":
        return <ShieldCheck className="w-3.5 h-3.5 text-lume-primary" />
      default:
        return <Folder className="w-3.5 h-3.5 text-mode-accent-bright" />
    }
  }

  const getFormatBadge = (format: VaultDocument["format"]) => {
    switch (format) {
      case "docx":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-500/15 border border-blue-500/30 text-[9px] font-mono text-blue-400 font-semibold uppercase tracking-wider">
            DOCX
          </span>
        )
      case "pdf":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-[9px] font-mono text-white/70 font-medium uppercase tracking-wider">
            PDF
          </span>
        )
    }
  }

  const getFileIcon = (doc: VaultDocument, isSelected: boolean) => {
    if (doc.id === "resume") {
      return <Sparkles className="w-4 h-4 text-mode-accent-bright shrink-0" />
    }
    return (
      <FileText
        className={`w-4 h-4 shrink-0 transition-colors ${
          isSelected ? "text-mode-accent-bright" : "text-white/60"
        }`}
      />
    )
  }

  return (
    <aside className="w-full flex flex-col gap-4 text-white">
      {/* Profile Summary Chip Card */}
      <div className="rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-xl p-4 sm:p-5 flex flex-col gap-3 shadow-[0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.05)] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-mode-accent/[0.08] rounded-full blur-3xl pointer-events-none" />

        {/* Availability Status Pill */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono text-emerald-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{contact?.availability || "AVAILABLE FOR SELECT OPPORTUNITIES"}</span>
          </div>
        </div>

        {/* Candidate Identity */}
        <div>
          <h3 className="text-base sm:text-lg font-bold font-display text-white tracking-tight">
            {displayCandidateName}
          </h3>
          <p className="text-xs font-mono text-white/60 mt-0.5">
            {hero?.role || "Full Stack & Creative Developer"}
          </p>
        </div>

        {/* Timezone / Location */}
        <div className="pt-2 border-t border-white/5 flex items-center gap-1 text-[11px] font-mono text-white/40">
          <MapPin className="w-3.5 h-3.5 text-white/40 shrink-0" />
          <span>{contact?.timezone || "Singapore (UTC+8)"}</span>
        </div>
      </div>

      {/* File Explorer Container Card */}
      <div className="rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-xl p-4 sm:p-5 flex flex-col shadow-[0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.05)] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-36 h-36 bg-mode-accent/[0.06] rounded-full blur-3xl pointer-events-none" />

        {/* Explorer Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-mode-accent/10 border border-mode-accent/30 text-mode-accent-bright">
              <FolderOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold font-display text-white tracking-wide">
                Document Vault
              </h2>
              <p className="text-[10px] font-mono text-white/40">Official Records & Credentials</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-white/60">
            {documents.length} Files
          </span>
        </div>

        {/* Search Filter Input */}
        <div className="mt-3 relative">
          <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search credentials and documents"
            placeholder="Search credentials, hackathons, awards..."
            className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] focus:bg-white/[0.06] border border-white/10 focus:border-mode-accent/40 focus:ring-1 focus:ring-mode-accent/20 text-xs font-mono text-white placeholder-white/30 transition-all outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear credential search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* File Tree List */}
        <div className="mt-3.5 flex flex-col gap-3 max-h-[calc(100vh-23rem)] min-h-[360px] overflow-y-auto pr-1.5 custom-scrollbar">
          {searchQuery ? (
            // Flat search results
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-mono text-white/40 px-1">
                {filteredDocs.length} matching document{filteredDocs.length === 1 ? "" : "s"}
              </span>
              {filteredDocs.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-white/10 bg-white/[0.015] text-center flex flex-col items-center gap-2.5 mt-1">
                  <p className="text-xs font-mono text-white/60">
                    No matching credentials for &ldquo;{searchQuery}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="px-3 py-1 rounded-lg bg-mode-accent/15 hover:bg-mode-accent/25 border border-mode-accent/30 text-[11px] font-mono text-mode-accent-bright transition-colors cursor-pointer"
                  >
                    Reset search
                  </button>
                </div>
              ) : (
                filteredDocs.map((doc) => {
                  const isSelected = selectedDocId === doc.id
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => onSelectDoc(doc.id)}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 group ${
                        isSelected
                          ? "bg-mode-accent/10 border-mode-accent/40 shadow-[0_0_20px_rgba(var(--mode-glow-rgb),0.15)] text-mode-accent-bright"
                          : "bg-white/[0.015] hover:bg-white/[0.04] border-white/5 hover:border-white/10 text-white/85 group-hover:text-white"
                      }`}
                    >
                      <div className="mt-0.5">{getFileIcon(doc, isSelected)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className={`text-xs truncate ${
                              isSelected
                                ? "text-mode-accent-bright font-bold"
                                : "text-white/85 group-hover:text-white font-semibold"
                            }`}
                          >
                            {doc.title}
                          </span>
                          {getFormatBadge(doc.format)}
                        </div>
                        <p className="text-[11px] text-white/50 truncate mt-0.5">{doc.subtitle}</p>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          ) : (
            // Hierarchical folder tree with granular folders
            activeFolders.map((folder) => {
              const isExpanded = Boolean(expandedFolders[folder.id])
              return (
                <div key={folder.id} className="flex flex-col">
                  {/* Folder Accordion Header */}
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleFolder(folder.id)}
                    className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-white/[0.03] text-xs font-mono text-white/60 hover:text-white transition-colors cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-1.5">
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-white/40" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-white/40" />
                      )}
                      {getFolderIcon(folder.iconType)}
                      <span className="font-medium text-white/80 uppercase tracking-wider text-[11px]">
                        {folder.name}
                      </span>
                    </div>
                    <span className="text-[10px] text-white/40 font-mono">
                      {folder.documents.length}
                    </span>
                  </button>

                  {/* Folder Items */}
                  {isExpanded && (
                    <div className="pl-3 mt-1 flex flex-col gap-1 border-l border-white/10 ml-2.5">
                      {folder.documents.map((doc) => {
                        const isSelected = selectedDocId === doc.id
                        return (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => onSelectDoc(doc.id)}
                            className={`w-full text-left p-2 rounded-xl border transition-all cursor-pointer flex items-start gap-2 group ${
                              isSelected
                                ? "bg-mode-accent/10 border-mode-accent/40 shadow-[0_0_20px_rgba(var(--mode-glow-rgb),0.15)] text-mode-accent-bright"
                                : "bg-white/[0.015] hover:bg-white/[0.04] border-white/5 hover:border-white/10 text-white/85 group-hover:text-white"
                            }`}
                          >
                            <div className="mt-0.5">{getFileIcon(doc, isSelected)}</div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1.5">
                                <span
                                  className={`text-xs truncate ${
                                    isSelected
                                      ? "text-mode-accent-bright font-bold"
                                      : "text-white/85 group-hover:text-white font-medium"
                                  }`}
                                >
                                  {doc.title}
                                </span>
                                {getFormatBadge(doc.format)}
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-white/40 mt-0.5">
                                <span className="truncate max-w-[150px]">{doc.subtitle}</span>
                                <span className="font-mono shrink-0">{doc.sizeLabel}</span>
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Direct Connect Quick Action Footer */}
      <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-xl flex flex-col gap-2.5 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
        <span className="text-[10px] font-mono uppercase tracking-wider text-white/40">
          Direct Connect
        </span>

        {contact?.email && (
          <button
            type="button"
            onClick={handleCopyEmail}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 hover:border-mode-accent/30 text-xs text-white/80 hover:text-white transition-all cursor-pointer group active:scale-[0.99]"
            title="Click to copy email address"
          >
            <div className="flex items-center gap-2 truncate">
              <Mail className="w-3.5 h-3.5 text-mode-accent-bright shrink-0" />
              <span className="font-mono text-xs truncate">{contact.email}</span>
            </div>
            {copied ? (
              <span className="flex items-center gap-1 text-[10px] font-mono text-mode-accent-bright shrink-0 font-medium">
                <Check className="w-3 h-3" /> Copied!
              </span>
            ) : (
              <span className="text-[10px] font-mono text-white/40 group-hover:text-white/70 shrink-0">
                Copy
              </span>
            )}
          </button>
        )}
        <span className="sr-only" role="status" aria-live="polite">
          {copied ? "Email address copied to clipboard" : ""}
        </span>

        <div className="flex items-center gap-2">
          {sanitizeHref(contact?.github) && (
            <a
              href={sanitizeHref(contact?.github)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/10 hover:border-mode-accent/30 text-xs text-white/70 hover:text-white transition-all font-mono shadow-[0_2px_8px_rgba(0,0,0,0.2)] hover:shadow-[0_0_15px_rgba(var(--mode-glow-rgb),0.1)] active:scale-[0.98]"
            >
              <Github className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
          )}
          {sanitizeHref(contact?.linkedin) && (
            <a
              href={sanitizeHref(contact?.linkedin)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/10 hover:border-mode-accent/30 text-xs text-white/70 hover:text-white transition-all font-mono shadow-[0_2px_8px_rgba(0,0,0,0.2)] hover:shadow-[0_0_15px_rgba(var(--mode-glow-rgb),0.1)] active:scale-[0.98]"
            >
              <Linkedin className="w-3.5 h-3.5" />
              <span>LinkedIn</span>
            </a>
          )}
        </div>
      </div>
    </aside>
  )
}

export default CvFileExplorer
