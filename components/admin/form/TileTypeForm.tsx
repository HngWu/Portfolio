"use client"

import * as React from "react"
import { Plus, Trash2, Tag, Link2, Layers, AlertTriangle, CheckCircle2 } from "lucide-react"
import { validateSkillsArchitecture } from "@/lib/skills/validate-architecture"

interface TileTypeFormProps {
  type: string
  content: Record<string, unknown>
  deepDive: Record<string, unknown>
  onChangeContent: (content: Record<string, unknown>) => void
  onChangeDeepDive: (deepDive: Record<string, unknown>) => void
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []
}

type EditableRecord = Record<string, unknown>

function ProjectTechStackInput({
  id,
  value,
  onChangeTags,
}: {
  id: string
  value: string[]
  onChangeTags: (tags: string[]) => void
}) {
  const [draft, setDraft] = React.useState(() => value.join(", "))
  const lastExternalRef = React.useRef(value.join(", "))

  React.useEffect(() => {
    const joined = value.join(", ")
    const parsedDraft = draft
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .join(", ")
    if (joined !== lastExternalRef.current && joined !== parsedDraft) {
      setDraft(joined)
    }
    lastExternalRef.current = joined
  }, [value, draft])

  return (
    <input
      id={id}
      type="text"
      value={draft}
      onChange={(e) => {
        const nextDraft = e.target.value
        setDraft(nextDraft)
        const tags = nextDraft
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
        lastExternalRef.current = tags.join(", ")
        onChangeTags(tags)
      }}
      placeholder="e.g. Next.js 16, React 19, SQLite, GSAP"
      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
    />
  )
}

export function TileTypeForm({
  type,
  content,
  deepDive,
  onChangeContent,
  onChangeDeepDive,
}: TileTypeFormProps) {
  const updateContentField = (key: string, value: unknown) => {
    onChangeContent({ ...content, [key]: value })
  }

  const updateDeepDiveField = (key: string, value: unknown) => {
    onChangeDeepDive({ ...deepDive, [key]: value })
  }

  // Helper for bullet list editing
  const renderListEditor = (
    label: string,
    items: string[],
    onUpdate: (newItems: string[]) => void,
    placeholder: string,
    idPrefix: string,
    helperText?: string
  ) => {
    const list = Array.isArray(items) ? items : []

    const handleAdd = () => {
      onUpdate([...list, ""])
    }

    const handleChange = (index: number, val: string) => {
      const updated = [...list]
      updated[index] = val
      onUpdate(updated)
    }

    const handleRemove = (index: number) => {
      onUpdate(list.filter((_, idx) => idx !== index))
    }

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-white/60 font-medium">
              {label} ({list.length})
            </label>
            {helperText && (
              <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed">{helperText}</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleAdd}
            aria-label={`Add item to ${label}`}
            className="flex items-center gap-1.5 text-xs font-mono text-lume-primary hover:underline px-2.5 py-1 rounded-lg bg-lume-primary/10 hover:bg-lume-primary/20 transition-colors"
          >
            <Plus className="size-3.5" />
            <span>Add Item</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {list.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                id={`${idPrefix}-${idx}`}
                type="text"
                value={item}
                onChange={(e) => handleChange(idx, e.target.value)}
                placeholder={placeholder}
                aria-label={`${label} item ${idx + 1}`}
                className="flex-1 bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all"
              />
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove ${label} item ${idx + 1}`}
                className="p-3 text-white/40 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors shrink-0"
                title="Remove item"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}

          {list.length === 0 && (
            <div className="p-4 rounded-xl border border-dashed border-white/10 text-center text-xs text-white/30 font-mono">
              No items added yet. Click &quot;Add Item&quot; to begin.
            </div>
          )}
        </div>
      </div>
    )
  }

  // 1. HERO TILE
  if (type === "hero") {
    return (
      <div className="space-y-6">
        <div>
          <label htmlFor="hero-role" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
            Role / Headline
          </label>
          <input
            id="hero-role"
            type="text"
            value={asString(content.role)}
            onChange={(e) => updateContentField("role", e.target.value)}
            placeholder="e.g. Software Engineer / Creative Developer"
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-semibold"
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            Primary headline displayed prominently in the hero section.
          </p>
        </div>

        <div>
          <label htmlFor="hero-mark" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
            Identity Badge / Mark
          </label>
          <input
            id="hero-mark"
            type="text"
            value={asString(content.mark)}
            onChange={(e) => updateContentField("mark", e.target.value)}
            placeholder="e.g. Available for Q3 2026 / Systems Architect"
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            Sub-badge or availability tagline displayed alongside the hero.
          </p>
        </div>

        <div>
          <label htmlFor="hero-description" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
            Quick Bio Description
          </label>
          <textarea
            id="hero-description"
            rows={3}
            value={asString(content.description)}
            onChange={(e) => updateContentField("description", e.target.value)}
            placeholder="Enter brief high-level bio..."
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all resize-y"
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            Concise overview shown in the default Quick-Pitch view.
          </p>
        </div>

        <div>
          <label htmlFor="hero-deep-description" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
            Deep Dive Biography
          </label>
          <textarea
            id="hero-deep-description"
            rows={4}
            value={asString(deepDive.description)}
            onChange={(e) => updateDeepDiveField("description", e.target.value)}
            placeholder={asString(content.description) || "Extended detailed background for Deep Dive view..."}
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all resize-y"
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            Comprehensive background and architectural philosophy for Deep Dive view.
          </p>
        </div>
      </div>
    )
  }

  // 2. PROJECT TILE
  if (type === "project") {
    const projectItems = Array.isArray(content.items)
      ? (content.items as EditableRecord[])
      : null

    if (projectItems && projectItems.length > 0) {
      const updateProjectItem = (index: number, patch: EditableRecord) => {
        const copy = projectItems.map((item, idx) =>
          idx === index ? { ...item, ...patch } : item
        )
        const lead = copy[0] || {}
        onChangeContent({
          ...content,
          name: asString(lead.name),
          description: asString(lead.description),
          tech_stack: asStringArray(lead.techStack ?? lead.tech_stack),
          github_url: asString(lead.githubUrl ?? lead.github_url),
          live_url: asString(lead.liveUrl ?? lead.live_url),
          featured: Boolean(lead.featured),
          items: copy,
        })
        onChangeDeepDive({
          ...deepDive,
          notes: asString(lead.notes),
          items: copy,
        })
      }

      const addProjectItem = () => {
        const newItem: EditableRecord = {
          id: "project-" + Date.now().toString(36),
          name: "New Project",
          description: "Brief description of the project.",
          techStack: [],
          category: "Web Application",
          year: new Date().getFullYear().toString(),
          githubUrl: "",
          liveUrl: "",
          featured: false,
          notes: "",
        }
        const copy = [...projectItems, newItem]
        onChangeContent({ ...content, items: copy })
        onChangeDeepDive({ ...deepDive, items: copy })
      }

      const removeProjectItem = (index: number) => {
        if (projectItems.length <= 1) return
        const copy = projectItems.filter((_, idx) => idx !== index)
        const lead = copy[0] || {}
        onChangeContent({
          ...content,
          name: asString(lead.name),
          description: asString(lead.description),
          tech_stack: asStringArray(lead.techStack ?? lead.tech_stack),
          github_url: asString(lead.githubUrl ?? lead.github_url),
          live_url: asString(lead.liveUrl ?? lead.live_url),
          featured: Boolean(lead.featured),
          items: copy,
        })
        onChangeDeepDive({
          ...deepDive,
          notes: asString(lead.notes),
          items: copy,
        })
      }

      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-white/90">
                Project Showcase Items ({projectItems.length})
              </h3>
              <p className="text-[11px] text-white/40 mt-0.5">
                These entries drive the interactive carousel on the portfolio project tile.
              </p>
            </div>
            <button
              type="button"
              onClick={addProjectItem}
              className="flex items-center gap-1.5 text-xs font-mono text-lume-primary hover:underline px-3 py-1.5 rounded-lg bg-lume-primary/10 hover:bg-lume-primary/20 transition-colors cursor-pointer"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Add Project</span>
            </button>
          </div>

          <div className="space-y-5">
            {projectItems.map((item, idx) => (
              <div
                key={asString(item.id) || idx}
                className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-blue-500/10 border border-blue-500/20 text-blue-400 font-bold">
                      #{idx + 1}
                    </span>
                    <span className="text-xs font-medium text-white/85">
                      {asString(item.name) || "Untitled Project"}
                    </span>
                  </div>
                  {projectItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeProjectItem(idx)}
                      aria-label={`Remove project ${asString(item.name) || idx + 1}`}
                      className="p-2 text-white/40 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`proj-item-${idx}-name`}
                      className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium"
                    >
                      Project Name
                    </label>
                    <input
                      id={`proj-item-${idx}-name`}
                      type="text"
                      value={asString(item.name)}
                      onChange={(e) => updateProjectItem(idx, { name: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`proj-item-${idx}-desc`}
                      className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium"
                    >
                      Short Description
                    </label>
                    <textarea
                      id={`proj-item-${idx}-desc`}
                      rows={2}
                      value={asString(item.description)}
                      onChange={(e) => updateProjectItem(idx, { description: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all resize-y"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`proj-item-${idx}-stack`}
                      className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium flex items-center gap-1.5"
                    >
                      <Tag className="size-3.5 text-lume-primary" aria-hidden="true" />
                      <span>Tech Stack (Comma Separated)</span>
                    </label>
                    <ProjectTechStackInput
                      id={`proj-item-${idx}-stack`}
                      value={asStringArray(item.techStack ?? item.tech_stack)}
                      onChangeTags={(tags) =>
                        updateProjectItem(idx, { techStack: tags, tech_stack: tags })
                      }
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`proj-item-${idx}-cat`}
                      className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium"
                    >
                      Category
                    </label>
                    <input
                      id={`proj-item-${idx}-cat`}
                      type="text"
                      value={asString(item.category)}
                      onChange={(e) => updateProjectItem(idx, { category: e.target.value })}
                      placeholder="Web Application"
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`proj-item-${idx}-year`}
                      className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium"
                    >
                      Year
                    </label>
                    <input
                      id={`proj-item-${idx}-year`}
                      type="text"
                      value={asString(item.year)}
                      onChange={(e) => updateProjectItem(idx, { year: e.target.value })}
                      placeholder="2026"
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`proj-item-${idx}-github`}
                      className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium"
                    >
                      GitHub URL
                    </label>
                    <input
                      id={`proj-item-${idx}-github`}
                      type="text"
                      value={asString(item.githubUrl ?? item.github_url)}
                      onChange={(e) =>
                        updateProjectItem(idx, {
                          githubUrl: e.target.value,
                          github_url: e.target.value,
                        })
                      }
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`proj-item-${idx}-live`}
                      className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium"
                    >
                      Live Demo URL
                    </label>
                    <input
                      id={`proj-item-${idx}-live`}
                      type="text"
                      value={asString(item.liveUrl ?? item.live_url)}
                      onChange={(e) =>
                        updateProjectItem(idx, {
                          liveUrl: e.target.value,
                          live_url: e.target.value,
                        })
                      }
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    const techStackArr = asStringArray(content.tech_stack ?? content.techStack)

    return (
      <div className="space-y-6">
        <div>
          <label htmlFor="project-name" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
            Project Name
          </label>
          <input
            id="project-name"
            type="text"
            value={asString(content.name)}
            onChange={(e) => updateContentField("name", e.target.value)}
            placeholder="e.g. TriviaDuel / SecureAsset"
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-semibold"
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            Project title as rendered on card headers and modal dialogs.
          </p>
        </div>

        <div>
          <label htmlFor="project-description" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
            Short Description
          </label>
          <textarea
            id="project-description"
            rows={2}
            value={asString(content.description)}
            onChange={(e) => updateContentField("description", e.target.value)}
            placeholder="High-level description of what the project does..."
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all resize-y"
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            Succinct one-to-two sentence overview of the product.
          </p>
        </div>

        <div>
          <label htmlFor="project-tech-stack" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium flex items-center gap-1.5">
            <Tag className="size-3.5 text-lume-primary" />
            <span>Tech Stack (Comma Separated)</span>
          </label>
          <ProjectTechStackInput
            id="project-tech-stack"
            value={techStackArr}
            onChangeTags={(tags) => updateContentField("tech_stack", tags)}
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            List of core frameworks and libraries, separated by commas.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
          <div>
            <label htmlFor="project-github-url" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium flex items-center gap-1.5">
              <Link2 className="size-3.5 text-blue-400" />
              <span>GitHub URL</span>
            </label>
            <input
              id="project-github-url"
              type="text"
              value={asString(content.github_url)}
              onChange={(e) => updateContentField("github_url", e.target.value)}
              placeholder="https://github.com/..."
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
            />
            <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
              Public or private source repository link.
            </p>
          </div>
          <div>
            <label htmlFor="project-live-url" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium flex items-center gap-1.5">
              <Link2 className="size-3.5 text-emerald-400" />
              <span>Live Demo URL</span>
            </label>
            <input
              id="project-live-url"
              type="text"
              value={asString(content.live_url)}
              onChange={(e) => updateContentField("live_url", e.target.value)}
              placeholder="https://..."
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
            />
            <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
              Production deployment or live staging URL.
            </p>
          </div>
        </div>

        <div className="pt-2">
          <label htmlFor="project-featured" className="flex items-center gap-3 cursor-pointer p-3.5 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/[0.04] transition-colors">
            <input
              id="project-featured"
              type="checkbox"
              checked={Boolean(content.featured)}
              onChange={(e) => updateContentField("featured", e.target.checked)}
              className="size-4 rounded bg-black/50 border-white/10 text-lume-primary focus:ring-0 cursor-pointer"
            />
            <div>
              <span className="text-sm text-white/90 font-medium">Highlight as Featured Project</span>
              <p className="text-[11px] text-white/40 leading-relaxed">Displays a glowing accent badge on the bento tile.</p>
            </div>
          </label>
        </div>

        <div className="pt-4 border-t border-white/5">
          <label htmlFor="project-notes" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
            Deep Dive Architectural Notes
          </label>
          <textarea
            id="project-notes"
            rows={3}
            value={asString(deepDive.notes)}
            onChange={(e) => updateDeepDiveField("notes", e.target.value)}
            placeholder="Technical details, engineering decisions, and sub-second metrics..."
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all resize-y"
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            Detailed performance benchmarks and design rationale for Deep Dive mode.
          </p>
        </div>
      </div>
    )
  }

  // 3. EXPERIENCE TILE (Stackable Deck Support)
  if (type === "experience") {
    const rawItems: EditableRecord[] = Array.isArray(content.items) && content.items.length > 0
      ? (content.items as EditableRecord[])
      : [
          {
            role: content.role || "Software Engineer Intern",
            company: content.company || "DBS Bank",
            date: content.date || "Apr 2025 - Mar 2026",
            category: "Enterprise & Fintech",
            highlights: content.highlights || [
              "Led full-stack system migrations and automated pipeline deployments",
              "Optimized data processing to speed up heavy application modules"
            ],
            deepDiveHighlights: deepDive.highlights || content.highlights || [
              "Migrated Martech Request Portal from MongoDB to MariaDB using Java Spring Boot APIs",
              "Automated CI/CD deployment pipelines using Jenkins on OpenShift"
            ],
          },
        ]

    const updateItem = (index: number, updatedFields: EditableRecord) => {
      const copy = rawItems.map((item, idx) => (idx === index ? { ...item, ...updatedFields } : item))
      onChangeContent({
        ...content,
        role: copy[0]?.role || "",
        company: copy[0]?.company || "",
        date: copy[0]?.date || "",
        highlights: copy[0]?.highlights || [],
        items: copy,
      })
      onChangeDeepDive({
        ...deepDive,
        highlights: copy[0]?.deepDiveHighlights || copy[0]?.highlights || [],
        items: copy,
      })
    }

    const addItem = () => {
      const newItem = {
        role: "New Role Title",
        company: "Company Name",
        date: "2024 - Present",
        category: "Engineering",
        highlights: ["Contributed to core application modules and feature releases"],
        deepDiveHighlights: ["Architected and delivered high-impact engineering solutions"],
      }
      const copy = [...rawItems, newItem]
      onChangeContent({
        ...content,
        role: copy[0]?.role || "",
        company: copy[0]?.company || "",
        date: copy[0]?.date || "",
        highlights: copy[0]?.highlights || [],
        items: copy,
      })
      onChangeDeepDive({
        ...deepDive,
        highlights: copy[0]?.deepDiveHighlights || copy[0]?.highlights || [],
        items: copy,
      })
    }

    const removeItem = (index: number) => {
      if (rawItems.length <= 1) return
      const copy = rawItems.filter((_, idx) => idx !== index)
      onChangeContent({
        ...content,
        role: copy[0]?.role || "",
        company: copy[0]?.company || "",
        date: copy[0]?.date || "",
        highlights: copy[0]?.highlights || [],
        items: copy,
      })
      onChangeDeepDive({
        ...deepDive,
        highlights: copy[0]?.deepDiveHighlights || copy[0]?.highlights || [],
        items: copy,
      })
    }

    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div>
            <h3 className="text-sm font-semibold text-white/90">Stackable Experience Roles ({rawItems.length})</h3>
            <p className="text-[11px] text-white/40 mt-0.5">
              Manage the 3D card deck. Cards are displayed in reverse-chronological order from top to bottom.
            </p>
          </div>
          <button
            type="button"
            onClick={addItem}
            className="flex items-center gap-1.5 text-xs font-mono text-lume-primary hover:underline px-3 py-1.5 rounded-lg bg-lume-primary/10 hover:bg-lume-primary/20 transition-colors"
          >
            <Plus className="size-3.5" />
            <span>Add Role Card</span>
          </button>
        </div>

        <div className="space-y-6">
          {rawItems.map((item, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-5 relative group/card"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-lume-primary/10 border border-lume-primary/20 text-lume-primary font-bold">
                    #{idx + 1} {idx === 0 ? "(Top / Active Card)" : `(Peek ${idx})`}
                  </span>
                  <span className="text-xs font-medium text-white/80">
                    {asString(item.role) || "Untitled Role"} {asString(item.company) ? `· ${asString(item.company)}` : ""}
                  </span>
                </div>
                {rawItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="p-2 text-white/40 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="Remove this role card"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium">
                    Role Title
                  </label>
                  <input
                    type="text"
                    value={asString(item.role)}
                    onChange={(e) => updateItem(idx, { role: e.target.value })}
                    placeholder="e.g. Software Engineer Intern"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium">
                    Company / Organization
                  </label>
                  <input
                    type="text"
                    value={asString(item.company)}
                    onChange={(e) => updateItem(idx, { company: e.target.value })}
                    placeholder="e.g. DBS Bank"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium">
                    Date Range
                  </label>
                  <input
                    type="text"
                    value={asString(item.date)}
                    onChange={(e) => updateItem(idx, { date: e.target.value })}
                    placeholder="e.g. Apr 2025 - Mar 2026"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium">
                    Category Tag
                  </label>
                  <input
                    type="text"
                    value={asString(item.category)}
                    onChange={(e) => updateItem(idx, { category: e.target.value })}
                    placeholder="e.g. Enterprise & Fintech / Web & 3D"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
                  />
                </div>
              </div>

              {renderListEditor(
                "Quick Pitch Highlights",
                asStringArray(item.highlights),
                (hls) => updateItem(idx, { highlights: hls }),
                "e.g. Led full-stack system migrations...",
                `exp-card-${idx}-hl`,
                "Summary bullet points shown on the front face."
              )}

              <div className="pt-3 border-t border-white/5">
                {renderListEditor(
                  "Deep Dive Technical Achievements",
                  asStringArray(item.deepDiveHighlights ?? item.highlights),
                  (hls) => updateItem(idx, { deepDiveHighlights: hls }),
                  "e.g. Migrated Martech Request Portal from MongoDB to MariaDB...",
                  `exp-card-${idx}-deep-hl`,
                  "Extended achievements shown in the Deep Dive mode."
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // 4. EDUCATION TILE (Stackable Deck Support)
  if (type === "education") {
    const rawItems: EditableRecord[] = Array.isArray(content.items) && content.items.length > 0
      ? (content.items as EditableRecord[])
      : [
          {
            degree: content.degree || "Diploma in Information Technology with Merit",
            institution: content.institution || "Nanyang Polytechnic",
            date: content.date || "Apr 2023 - Apr 2026",
            gpa: content.gpa || "3.91",
            honours: deepDive.honours || "Gold Medalist & Ngee Ann Kongsi Tertiary Award",
            level: "polytechnic",
            levelLabel: "Diploma",
          },
        ]

    const updateItem = (index: number, updatedFields: EditableRecord) => {
      const copy = rawItems.map((item, idx) => (idx === index ? { ...item, ...updatedFields } : item))
      onChangeContent({
        ...content,
        degree: copy[0]?.degree || "",
        institution: copy[0]?.institution || "",
        date: copy[0]?.date || "",
        gpa: copy[0]?.gpa || "",
        items: copy,
      })
      onChangeDeepDive({
        ...deepDive,
        degree: copy[0]?.degree || "",
        institution: copy[0]?.institution || "",
        date: copy[0]?.date || "",
        gpa: copy[0]?.gpa || "",
        honours: copy[0]?.honours || "",
        items: copy,
      })
    }

    const addItem = () => {
      const newItem = {
        degree: "New Degree / Certificate",
        institution: "Institution Name",
        date: "2024 - 2028",
        gpa: "-",
        honours: "-",
        level: "university",
        levelLabel: "University",
      }
      const copy = [...rawItems, newItem]
      onChangeContent({
        ...content,
        degree: copy[0]?.degree || "",
        institution: copy[0]?.institution || "",
        date: copy[0]?.date || "",
        gpa: copy[0]?.gpa || "",
        items: copy,
      })
      onChangeDeepDive({
        ...deepDive,
        degree: copy[0]?.degree || "",
        institution: copy[0]?.institution || "",
        date: copy[0]?.date || "",
        gpa: copy[0]?.gpa || "",
        honours: copy[0]?.honours || "",
        items: copy,
      })
    }

    const removeItem = (index: number) => {
      if (rawItems.length <= 1) return
      const copy = rawItems.filter((_, idx) => idx !== index)
      onChangeContent({
        ...content,
        degree: copy[0]?.degree || "",
        institution: copy[0]?.institution || "",
        date: copy[0]?.date || "",
        gpa: copy[0]?.gpa || "",
        items: copy,
      })
      onChangeDeepDive({
        ...deepDive,
        degree: copy[0]?.degree || "",
        institution: copy[0]?.institution || "",
        date: copy[0]?.date || "",
        gpa: copy[0]?.gpa || "",
        honours: copy[0]?.honours || "",
        items: copy,
      })
    }

    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div>
            <h3 className="text-sm font-semibold text-white/90">Stackable Education Levels ({rawItems.length})</h3>
            <p className="text-[11px] text-white/40 mt-0.5">
              Manage the 3D education stack. Items are displayed from top to bottom (NUS → NYP → O-Level → PSLE).
            </p>
          </div>
          <button
            type="button"
            onClick={addItem}
            className="flex items-center gap-1.5 text-xs font-mono text-blue-400 hover:underline px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 transition-colors"
          >
            <Plus className="size-3.5" />
            <span>Add Education Level</span>
          </button>
        </div>

        <div className="space-y-6">
          {rawItems.map((item, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-5 relative group/card"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-blue-500/10 border border-blue-500/20 text-[#4A8FFF] font-bold">
                    #{idx + 1} {idx === 0 ? "(Top / Active Card)" : `(Peek ${idx})`}
                  </span>
                  <span className="text-xs font-medium text-white/80">
                    {asString(item.degree) || "Untitled Program"} {asString(item.institution) ? `· ${asString(item.institution)}` : ""}
                  </span>
                </div>
                {rawItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="p-2 text-white/40 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="Remove this education card"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium">
                    Degree / Qualification Title
                  </label>
                  <input
                    type="text"
                    value={asString(item.degree)}
                    onChange={(e) => updateItem(idx, { degree: e.target.value })}
                    placeholder="e.g. Bachelor of Computing in Computer Science"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/20 transition-all font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium">
                    Institution Name
                  </label>
                  <input
                    type="text"
                    value={asString(item.institution)}
                    onChange={(e) => updateItem(idx, { institution: e.target.value })}
                    placeholder="e.g. National University of Singapore"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/20 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium">
                    Study Period / Date Range
                  </label>
                  <input
                    type="text"
                    value={asString(item.date)}
                    onChange={(e) => updateItem(idx, { date: e.target.value })}
                    placeholder="e.g. Aug 2028 - Aug 2032"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/20 transition-all font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium">
                    GPA / Score
                  </label>
                  <input
                    type="text"
                    value={asString(item.gpa)}
                    onChange={(e) => updateItem(idx, { gpa: e.target.value })}
                    placeholder="e.g. 3.91 / 4.00 or 251"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/20 transition-all font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium">
                    Level Badge Label
                  </label>
                  <input
                    type="text"
                    value={asString(item.levelLabel) || asString(item.level)}
                    onChange={(e) =>
                      updateItem(idx, {
                        levelLabel: e.target.value,
                        level: e.target.value.toLowerCase(),
                      })
                    }
                    placeholder="e.g. University / Diploma / Secondary / Primary"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/20 transition-all font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-1.5 font-medium">
                    Honours / Awards & Distinctions
                  </label>
                  <input
                    type="text"
                    value={asString(item.honours)}
                    onChange={(e) => updateItem(idx, { honours: e.target.value })}
                    placeholder="e.g. Gold Medalist & Ngee Ann Kongsi Tertiary Award"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/20 transition-all"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // 5. SKILL TILE
  if (type === "skill") {
    const tags = asStringArray(content.tags)
    const hasArchitecture = content.architecture !== undefined && content.architecture !== null
    const archValidation = hasArchitecture
      ? validateSkillsArchitecture(content.architecture)
      : null

    const handleAddTag = () => {
      updateContentField("tags", [...tags, ""])
    }

    const handleTagChange = (index: number, val: string) => {
      const updated = [...tags]
      updated[index] = val
      updateContentField("tags", updated)
    }

    const handleRemoveTag = (index: number) => {
      updateContentField("tags", tags.filter((_, idx) => idx !== index))
    }

    return (
      <div className="space-y-6">
        {/* Exploded Layers Architecture Dataset Summary (preserved on tag edits) */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="size-4 text-lume-secondary shrink-0" aria-hidden="true" />
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-white/85 font-semibold">
                  Architecture Map Dataset
                </h3>
                <p className="text-[11px] text-white/45 mt-0.5 leading-relaxed">
                  Stored in <code className="text-white/70">content.architecture</code> across SQLite and Supabase. Edit the full graph in the <strong className="text-white/75">Raw JSON</strong> tab — saving validates all IDs, references, and URLs.
                </p>
              </div>
            </div>
            {archValidation?.ok ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 shrink-0">
                <CheckCircle2 className="size-3" aria-hidden="true" />
                v{archValidation.data.version} Valid
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/10 border border-amber-500/25 text-amber-300 shrink-0">
                <AlertTriangle className="size-3" aria-hidden="true" />
                {hasArchitecture ? "Invalid" : "Missing"}
              </span>
            )}
          </div>

          {archValidation?.ok ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <div className="rounded-xl bg-black/40 border border-white/5 p-2.5 text-center">
                <div className="text-sm font-mono font-bold text-white">{archValidation.data.nodes.length}</div>
                <div className="text-[10px] font-mono text-white/40 uppercase">Judgments</div>
              </div>
              <div className="rounded-xl bg-black/40 border border-white/5 p-2.5 text-center">
                <div className="text-sm font-mono font-bold text-white">{archValidation.data.edges.length}</div>
                <div className="text-[10px] font-mono text-white/40 uppercase">Links</div>
              </div>
              <div className="rounded-xl bg-black/40 border border-white/5 p-2.5 text-center">
                <div className="text-sm font-mono font-bold text-white">{archValidation.data.skills.length}</div>
                <div className="text-[10px] font-mono text-white/40 uppercase">Site Skills</div>
              </div>
              <div className="rounded-xl bg-black/40 border border-white/5 p-2.5 text-center">
                <div className="text-sm font-mono font-bold text-white">{archValidation.data.additionalExperienceStack.length}</div>
                <div className="text-[10px] font-mono text-white/40 uppercase">Exp. Stack</div>
              </div>
            </div>
          ) : (
            <p className="text-[11px] font-mono text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5">
              {archValidation && !archValidation.ok
                ? archValidation.error
                : "No content.architecture payload found. Run scripts/seed-skills-architecture.ts or paste a validated dataset in Raw JSON."}
            </p>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-white/60 font-medium">
                Compatibility Skill Tags ({tags.length})
              </label>
              <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed">
                Auto-synced from <code className="text-white/60">content.architecture</code> on save. Editing here preserves the architecture graph.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddTag}
              aria-label="Add Skill Tag"
              className="flex items-center gap-1.5 text-xs font-mono text-lume-primary hover:underline px-2.5 py-1 rounded-lg bg-lume-primary/10 hover:bg-lume-primary/20 transition-colors"
            >
              <Plus className="size-3.5" />
              <span>Add Skill Tag</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {tags.map((tag, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 bg-black/50 border border-white/10 rounded-xl px-3 py-1.5 focus-within:border-lume-primary/60 focus-within:ring-1 focus-within:ring-lume-primary/20 transition-all"
              >
                <input
                  id={`skill-tag-${idx}`}
                  type="text"
                  value={tag}
                  onChange={(e) => handleTagChange(idx, e.target.value)}
                  placeholder="e.g. Next.js 16"
                  aria-label={`Skill tag ${idx + 1}`}
                  className="w-full bg-transparent py-1 text-xs text-white placeholder:text-white/25 focus:outline-none font-mono"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveTag(idx)}
                  aria-label={`Remove skill tag ${idx + 1}`}
                  className="p-1 text-white/40 hover:text-red-400 rounded-lg transition-colors shrink-0"
                  title="Remove tag"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>

          {tags.length === 0 && (
            <div className="p-4 rounded-xl border border-dashed border-white/10 text-center text-xs text-white/30 font-mono">
              No skill tags added. Click &quot;Add Skill Tag&quot; to begin.
            </div>
          )}
        </div>
      </div>
    )
  }

  // 6. STAT TILE
  if (type === "stat") {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
          <div>
            <label htmlFor="stat-value" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
              Metric Value / Figure
            </label>
            <input
              id="stat-value"
              type="text"
              value={asString(content.value)}
              onChange={(e) => updateContentField("value", e.target.value)}
              placeholder="e.g. 12+ / 1yr / 99.9%"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono font-bold"
            />
            <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
              Large stat counter value (supports suffix/symbols).
            </p>
          </div>
          <div>
            <label htmlFor="stat-label" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
              Metric Label
            </label>
            <input
              id="stat-label"
              type="text"
              value={asString(content.label)}
              onChange={(e) => updateContentField("label", e.target.value)}
              placeholder="e.g. Projects / Repositories"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all"
            />
            <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
              Short descriptive caption below the numeric figure.
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="stat-deep-label" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
            Deep Dive Label Extension
          </label>
          <input
            id="stat-deep-label"
            type="text"
            value={asString(deepDive.label)}
            onChange={(e) => updateDeepDiveField("label", e.target.value)}
            placeholder={asString(content.label) || "e.g. Total Open Source Repositories"}
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all"
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            Extended context label displayed when deep dive mode is active.
          </p>
        </div>
      </div>
    )
  }

  // 7. CONTACT TILE
  if (type === "contact") {
    return (
      <div className="space-y-6">
        <div>
          <label htmlFor="contact-email" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
            Primary Email Address
          </label>
          <input
            id="contact-email"
            type="email"
            value={asString(content.email)}
            onChange={(e) => updateContentField("email", e.target.value)}
            placeholder="e.g. developer@example.com"
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            Direct email contact address for copy and click actions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
          <div>
            <label htmlFor="contact-github" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
              GitHub Profile URL
            </label>
            <input
              id="contact-github"
              type="text"
              value={asString(content.github)}
              onChange={(e) => updateContentField("github", e.target.value)}
              placeholder="https://github.com/..."
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
            />
            <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
              Public GitHub developer profile link.
            </p>
          </div>
          <div>
            <label htmlFor="contact-linkedin" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
              LinkedIn Profile URL
            </label>
            <input
              id="contact-linkedin"
              type="text"
              value={asString(content.linkedin)}
              onChange={(e) => updateContentField("linkedin", e.target.value)}
              placeholder="https://linkedin.com/in/..."
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
            />
            <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
              Professional LinkedIn profile link.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
          <div>
            <label htmlFor="contact-timezone" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
              Timezone / Location
            </label>
            <input
              id="contact-timezone"
              type="text"
              value={asString(deepDive.timezone)}
              onChange={(e) => updateDeepDiveField("timezone", e.target.value)}
              placeholder="e.g. Singapore (SST - UTC+8)"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
            />
            <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
              Standard operational timezone and country.
            </p>
          </div>
          <div>
            <label htmlFor="contact-availability" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
              Availability Status
            </label>
            <input
              id="contact-availability"
              type="text"
              value={asString(deepDive.availability)}
              onChange={(e) => updateDeepDiveField("availability", e.target.value)}
              placeholder="e.g. Available Q3 2026"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-lume-primary placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono font-medium"
            />
            <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
              Current hiring / contract availability status.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // 8. AWARD TILE
  if (type === "award") {
    return (
      <div className="space-y-6">
        <div>
          <label htmlFor="award-name" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
            Award Name
          </label>
          <input
            id="award-name"
            type="text"
            value={asString(content.name)}
            onChange={(e) => updateContentField("name", e.target.value)}
            placeholder="e.g. WorldSkills Singapore Silver Medalist"
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-semibold"
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            Official title of the award or competition award.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
          <div>
            <label htmlFor="award-issuer" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
              Issuer / Organization
            </label>
            <input
              id="award-issuer"
              type="text"
              value={asString(content.issuer)}
              onChange={(e) => updateContentField("issuer", e.target.value)}
              placeholder="e.g. WorldSkills / NYP"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all"
            />
            <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
              Conferring organization or organizer.
            </p>
          </div>
          <div>
            <label htmlFor="award-date" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
              Date Awarded
            </label>
            <input
              id="award-date"
              type="text"
              value={asString(content.date)}
              onChange={(e) => updateContentField("date", e.target.value)}
              placeholder="e.g. Aug 2025"
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
            />
            <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
              Month and year received.
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="award-desc" className="block text-xs font-mono uppercase tracking-wider text-white/60 mb-2 font-medium">
            Award Description
          </label>
          <textarea
            id="award-desc"
            rows={3}
            value={asString(content.desc)}
            onChange={(e) => updateContentField("desc", e.target.value)}
            placeholder="Brief details regarding the achievement..."
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all resize-y"
          />
          <p className="text-[11px] text-white/40 mt-1.5 leading-relaxed">
            Brief summary of criteria, challenge scope, and achievement.
          </p>
        </div>
      </div>
    )
  }

  // Generic / Default fallback
  return (
    <div className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl text-xs text-white/60 font-mono leading-relaxed space-y-1">
      <p className="font-semibold text-white/80">Custom Type Schema: &quot;{type}&quot;</p>
      <p className="text-white/40 text-[11px]">
        Use the Raw JSON editor to configure arbitrary attributes, or select a standard category above.
      </p>
    </div>
  )
}
