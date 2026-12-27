"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  type Project,
} from "@/app/actions/projects"
import { GlassCard } from "@/components/ui/GlassCard"
import { DatabaseBadge } from "@/components/admin/DatabaseBadge"
import {
  Plus,
  Trash2,
  Settings2,
  Search,
  X,
  Github,
  Star,
  Layers,
  ExternalLink,
  LayoutGrid,
  Save,
  Loader2,
} from "lucide-react"
import { useToastStore } from "@/store/useToastStore"
import { useConfirmStore } from "@/store/useConfirmStore"
import { useDatabaseStore } from "@/store/useDatabaseStore"

interface ProjectFormModalProps {
  isOpen: boolean
  editingProject: Project | null
  onClose: () => void
  onSaved: () => Promise<void>
}

const emptySubscribe = () => () => {}

function useIsClient() {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
}

function ProjectFormModal({
  isOpen,
  editingProject,
  onClose,
  onSaved,
}: ProjectFormModalProps) {
  const { addToast } = useToastStore()
  const mounted = useIsClient()
  const [isSaving, setIsSaving] = React.useState(false)
  const [name, setName] = React.useState(editingProject?.name ?? "")
  const [description, setDescription] = React.useState(editingProject?.description ?? "")
  const [techStackInput, setTechStackInput] = React.useState(
    (editingProject?.tech_stack || []).join(", ")
  )
  const [githubUrl, setGithubUrl] = React.useState(editingProject?.github_url ?? "")
  const [liveUrl, setLiveUrl] = React.useState(editingProject?.live_url ?? "")
  const [featured, setFeatured] = React.useState(Boolean(editingProject?.featured))

  const dialogRef = React.useRef<HTMLDivElement>(null)
  const nameInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const focusTimer = window.setTimeout(() => nameInputRef.current?.focus(), 0)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSaving) {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen, isSaving, onClose])

  if (!mounted || !isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      addToast("Project name is required.", "error")
      return
    }

    setIsSaving(true)
    const payload = {
      name: trimmedName,
      description: description.trim(),
      tech_stack: techStackInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      github_url: githubUrl.trim(),
      live_url: liveUrl.trim(),
      featured,
    }

    try {
      if (editingProject) {
        await updateProject(editingProject.id, payload)
        addToast(`Project "${trimmedName}" updated`, "success")
      } else {
        await createProject(payload)
        addToast(`Project "${trimmedName}" created`, "success")
      }
      await onSaved()
      onClose()
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to save project.",
        "error"
      )
    } finally {
      setIsSaving(false)
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-md"
        onClick={!isSaving ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        className="relative z-10 w-full max-w-lg rounded-3xl border border-white/10 bg-[#0d0f0e] p-5 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)] max-h-[90dvh] overflow-y-auto animate-in zoom-in-95 duration-150"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h2 id="project-modal-title" className="text-base font-semibold text-white">
              {editingProject ? "Edit Project" : "Add Project"}
            </h2>
            <p className="text-xs text-white/50 mt-0.5">
              {editingProject
                ? "Update details displayed inside the project showcase tile."
                : "Append a new project entry to the portfolio showcase."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close project editor"
            className="p-2 rounded-xl text-white/45 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="proj-modal-name"
              className="block text-[11px] font-mono uppercase tracking-wider text-white/65 mb-1.5"
            >
              Project Name <span className="text-lume-primary">*</span>
            </label>
            <input
              ref={nameInputRef}
              id="proj-modal-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. TriviaDuel"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-2 focus:ring-lume-primary/20 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor="proj-modal-desc"
              className="block text-[11px] font-mono uppercase tracking-wider text-white/65 mb-1.5"
            >
              Description
            </label>
            <textarea
              id="proj-modal-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise summary of what this project does"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-2 focus:ring-lume-primary/20 transition-all resize-y"
            />
          </div>

          <div>
            <label
              htmlFor="proj-modal-stack"
              className="block text-[11px] font-mono uppercase tracking-wider text-white/65 mb-1.5"
            >
              Tech Stack (comma-separated)
            </label>
            <input
              id="proj-modal-stack"
              type="text"
              value={techStackInput}
              onChange={(e) => setTechStackInput(e.target.value)}
              placeholder="Next.js 16, React 19, TypeScript"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-2 focus:ring-lume-primary/20 transition-all font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="proj-modal-github"
                className="block text-[11px] font-mono uppercase tracking-wider text-white/65 mb-1.5"
              >
                GitHub URL
              </label>
              <input
                id="proj-modal-github"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-2 focus:ring-lume-primary/20 transition-all font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="proj-modal-live"
                className="block text-[11px] font-mono uppercase tracking-wider text-white/65 mb-1.5"
              >
                Live Demo URL
              </label>
              <input
                id="proj-modal-live"
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-2 focus:ring-lume-primary/20 transition-all font-mono"
              />
            </div>
          </div>

          <label
            htmlFor="proj-modal-featured"
            className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/10 cursor-pointer hover:bg-white/[0.04] transition-colors"
          >
            <input
              id="proj-modal-featured"
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="size-4 rounded border-white/20 bg-black/50 text-lume-primary cursor-pointer"
            />
            <div>
              <span className="text-xs font-medium text-white/90">Featured Project</span>
              <p className="text-[11px] text-white/45">Highlight this entry with a featured badge.</p>
            </div>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-xs font-medium text-white/65 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-lume-primary text-black hover:bg-lume-primary/90 transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="size-3.5" aria-hidden="true" />
                  <span>{editingProject ? "Save Project" : "Create Project"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}

export default function ProjectsAdminPage() {
  const { addToast } = useToastStore()
  const { confirm } = useConfirmStore()
  const dataVersion = useDatabaseStore((s) => s.dataVersion)

  const [projects, setProjects] = React.useState<Project[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [editingProject, setEditingProject] = React.useState<Project | null>(null)

  const fetchProjects = React.useCallback(async () => {
    const data = await getProjects()
    return data || []
  }, [])

  React.useEffect(() => {
    let active = true
    const run = async () => {
      try {
        const data = await fetchProjects()
        if (active) setProjects(data)
      } catch (err) {
        if (active) {
          addToast(
            `Failed to load projects: ${err instanceof Error ? err.message : "Unknown error"}`,
            "error"
          )
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void run()
    return () => {
      active = false
    }
  }, [fetchProjects, dataVersion, addToast])

  const reloadProjects = React.useCallback(async () => {
    const data = await fetchProjects()
    setProjects(data)
  }, [fetchProjects])

  const handleDelete = async (project: Project) => {
    const shouldDelete = await confirm({
      title: "Delete Project?",
      message: project.isSubItem
        ? `Are you sure you want to remove "${project.name}" from the project showcase tile?`
        : `Are you sure you want to delete project tile "${project.name}"?`,
      confirmText: "Delete Project",
      cancelText: "Cancel",
      isDestructive: true,
    })

    if (!shouldDelete) return

    try {
      await deleteProject(project.id)
      addToast(`Project "${project.name}" deleted`, "success")
      await reloadProjects()
    } catch (err) {
      addToast(
        `Failed to delete: ${err instanceof Error ? err.message : "Unknown error"}`,
        "error"
      )
    }
  }

  const displayedProjects = projects.filter((p) => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return (
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.tech_stack?.some((t) => t.toLowerCase().includes(q))
    )
  })

  const parentTileId = projects[0]?.tileId

  return (
    <div className="space-y-6 pb-36 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center flex-wrap gap-2">
            <h1 className="text-2xl font-display text-white">Projects Manager</h1>
            <span className="text-xs font-mono text-white/45 bg-white/5 px-2.5 py-0.5 rounded-full border border-white/5 tabular-nums">
              {displayedProjects.length}
              {searchQuery.trim() ? ` / ${projects.length}` : " Total"}
            </span>
            <DatabaseBadge />
          </div>
          <p className="text-xs sm:text-sm text-white/50 mt-1">
            Add, edit, and organize showcase projects rendered in the portfolio bento grid.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {parentTileId && (
            <Link
              href={`/admin/tiles/${parentTileId}`}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-white/5 hover:bg-white/10 text-white/75 hover:text-white border border-white/10 rounded-xl transition-all text-xs font-mono"
            >
              <LayoutGrid className="size-3.5 text-blue-400" aria-hidden="true" />
              <span>Configure Tile</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingProject(null)
              setIsModalOpen(true)
            }}
            aria-label="Add new project"
            className="flex items-center gap-2 px-5 py-2.5 bg-lume-primary text-black rounded-xl hover:bg-lume-primary/90 transition-all active:scale-95 shadow-[0_0_20px_color-mix(in_srgb,var(--lume-primary)_22%,transparent)] text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Add Project</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex items-center justify-between p-2 bg-white/[0.02] border border-white/5 rounded-2xl backdrop-blur-xl">
        <div className="relative w-full max-w-md">
          <Search
            className="size-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="search-projects"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects by name, description, or tech stack..."
            aria-label="Search projects by name, description, or tech stack"
            className="w-full h-[42px] bg-black/50 border border-white/10 rounded-xl pl-9 pr-8 py-2.5 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/30 hover:text-white transition-colors cursor-pointer"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Projects List */}
      {isLoading ? (
        <div className="grid gap-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl animate-pulse flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="size-9 rounded-xl bg-white/5 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-40 bg-white/10 rounded" />
                  <div className="h-3 w-full max-w-md bg-white/5 rounded" />
                </div>
              </div>
              <div className="h-8 w-20 bg-white/5 rounded-xl shrink-0" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3">
          {displayedProjects.map((project) => (
            <GlassCard
              key={project.id}
              interactive={false}
              className="p-4 sm:p-5 group hover:border-lume-primary/30 transition-all duration-200 bg-white/[0.015] border-white/5 rounded-2xl"
              contentClassName="sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start sm:items-center gap-4 overflow-hidden min-w-0">
                <div className="size-9 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center text-xs font-mono text-white/45 shrink-0 tabular-nums">
                  #{project.order_val}
                </div>

                <div className="overflow-hidden space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm font-semibold text-white/95">{project.name}</span>
                    {project.featured && (
                      <span className="text-[10px] font-mono text-lume-primary bg-lume-primary/10 px-2 py-0.5 rounded border border-lume-primary/20 uppercase tracking-wider inline-flex items-center gap-1">
                        <Star className="size-2.5 fill-lume-primary" aria-hidden="true" />
                        <span>Featured</span>
                      </span>
                    )}
                  </div>

                  {project.description && (
                    <div className="text-xs text-white/50 line-clamp-2 max-w-2xl leading-relaxed">
                      {project.description}
                    </div>
                  )}

                  {project.tech_stack && project.tech_stack.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {project.tech_stack.map((tech, idx) => (
                        <span
                          key={`${tech}-${idx}`}
                          className="text-[10px] font-mono text-white/50 bg-white/5 px-2 py-0.5 rounded border border-white/5"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t sm:border-t-0 border-white/5 pt-3 sm:pt-0 shrink-0">
                {project.live_url && (
                  <a
                    href={project.live_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View live demo for ${project.name}`}
                    className="p-2 bg-white/5 hover:bg-white/10 text-white/55 hover:text-white rounded-xl transition-all border border-white/5"
                    title="Live Demo"
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                )}
                {project.github_url && (
                  <a
                    href={project.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View source code repository for ${project.name}`}
                    className="p-2 bg-white/5 hover:bg-white/10 text-white/55 hover:text-white rounded-xl transition-all border border-white/5"
                    title="GitHub Repo"
                  >
                    <Github className="size-3.5" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(project)
                    setIsModalOpen(true)
                  }}
                  aria-label={`Edit project ${project.name}`}
                  className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 text-white/75 hover:text-white rounded-xl text-xs font-semibold transition-all border border-white/5 cursor-pointer"
                  title="Edit Project Details"
                >
                  <Settings2 className="size-3.5 text-lume-primary" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(project)}
                  aria-label={`Delete project ${project.name}`}
                  className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400/75 hover:text-red-400 rounded-xl transition-all border border-red-500/20 cursor-pointer"
                  title="Delete Project"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </GlassCard>
          ))}

          {displayedProjects.length === 0 && (
            <div className="text-center py-16 bg-white/[0.01] rounded-3xl border border-dashed border-white/10 p-6 sm:p-8 space-y-3">
              <Layers className="size-8 text-white/20 mx-auto" aria-hidden="true" />
              <p className="text-xs font-mono text-white/45">
                {searchQuery.trim()
                  ? `No projects match "${searchQuery.trim()}".`
                  : "No projects found in the active database."}
              </p>
              {searchQuery.trim() ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-mono text-white/75 hover:text-white transition-colors cursor-pointer"
                >
                  Clear Search
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(null)
                    setIsModalOpen(true)
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lume-primary/15 hover:bg-lume-primary/25 text-lume-primary border border-lume-primary/30 text-xs font-mono transition-colors cursor-pointer"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>Add First Project</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <ProjectFormModal
        key={isModalOpen ? (editingProject?.id ?? "new") : "closed"}
        isOpen={isModalOpen}
        editingProject={editingProject}
        onClose={() => setIsModalOpen(false)}
        onSaved={reloadProjects}
      />
    </div>
  )
}
