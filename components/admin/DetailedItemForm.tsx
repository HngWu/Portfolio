"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Save, Loader2 } from "lucide-react"
import { DatabaseBadge } from "@/components/admin/DatabaseBadge"
import { DetailedItemRow, DetailedItemInsert, DetailedItemUpdate } from "@/app/actions/detailed-items"
import { BasicInfoFields } from "./form/BasicInfoFields"
import { TypePayloadEditor } from "./form/TypePayloadEditor"
import { RawJsonEditor } from "./form/RawJsonEditor"
import { useToastStore } from "@/store/useToastStore"
import type { Json } from "@/types/supabase"

interface DetailedItemFormProps {
  initialData?: DetailedItemRow
  onSubmit: (data: DetailedItemInsert | DetailedItemUpdate) => Promise<void>
  title: string
}

function safeObject(raw: Json | null | undefined): Record<string, unknown> {
  if (!raw) return {}
  if (typeof raw === "object" && !Array.isArray(raw)) return raw as Record<string, unknown>
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      return {}
    }
  }
  return {}
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []
}

export function DetailedItemForm({ initialData, onSubmit, title }: DetailedItemFormProps) {
  const router = useRouter()
  const { addToast } = useToastStore()
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const initialContent = React.useMemo(() => safeObject(initialData?.content), [initialData])
  const initialDeepDive = React.useMemo(() => safeObject(initialData?.deep_dive), [initialData])

  const [type, setType] = React.useState<string>(initialData?.type || "project")
  const [customType, setCustomType] = React.useState<string>(
    initialData?.type && !["project", "experience", "education"].includes(initialData.type)
      ? initialData.type
      : ""
  )
  const [itemTitle, setItemTitle] = React.useState(initialData?.title || "")
  const [subtitle, setSubtitle] = React.useState(initialData?.subtitle || "")
  const [dateRange, setDateRange] = React.useState(initialData?.date_range || "")
  const [orderVal, setOrderVal] = React.useState(initialData?.order_val ?? 0)

  // Raw JSON inputs
  const [rawContent, setRawContent] = React.useState(JSON.stringify(initialContent, null, 2))
  const [rawDeepDive, setRawDeepDive] = React.useState(JSON.stringify(initialDeepDive, null, 2))
  const [showRawJson, setShowRawJson] = React.useState(false)

  // Experience state
  const [expHighlights, setExpHighlights] = React.useState<string[]>(
    asStringArray(initialContent.highlights)
  )
  const [expDeepHighlights, setExpDeepHighlights] = React.useState<string[]>(
    asStringArray(initialDeepDive.highlights)
  )

  // Education state
  const [eduGpa, setEduGpa] = React.useState(
    asString(initialContent.gpa) || asString(initialDeepDive.gpa)
  )
  const [eduDegree, setEduDegree] = React.useState(asString(initialDeepDive.degree))
  const [eduInstitution, setEduInstitution] = React.useState(asString(initialDeepDive.institution))
  const [eduHonours, setEduHonours] = React.useState(asString(initialDeepDive.honours))

  // Project state
  const [projTechStack, setProjTechStack] = React.useState<string>(() => {
    const arr = asStringArray(initialContent.tech_stack ?? initialContent.techStack)
    return arr.join(", ")
  })
  const [projGithubUrl, setProjGithubUrl] = React.useState(
    asString(initialContent.github_url ?? initialContent.githubUrl)
  )
  const [projLiveUrl, setProjLiveUrl] = React.useState(
    asString(initialContent.live_url ?? initialContent.liveUrl)
  )
  const [projFeatured, setProjFeatured] = React.useState<boolean>(
    Boolean(initialContent.featured)
  )
  const [projNotes, setProjNotes] = React.useState<string>(asString(initialDeepDive.notes))

  const isCustomType = type === "custom" || !["project", "experience", "education"].includes(type)
  const activeType = isCustomType ? customType || type : type

  const getVisualPayloads = React.useCallback((): {
    currentContent: Record<string, unknown>
    currentDeepDive: Record<string, unknown>
  } => {
    if (activeType === "experience") {
      return {
        currentContent: { highlights: expHighlights },
        currentDeepDive: { highlights: expDeepHighlights },
      }
    }
    if (activeType === "education") {
      return {
        currentContent: { gpa: eduGpa },
        currentDeepDive: {
          gpa: eduGpa,
          degree: eduDegree,
          institution: eduInstitution,
          honours: eduHonours,
        },
      }
    }
    if (activeType === "project") {
      const techArray = projTechStack
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
      return {
        currentContent: {
          tech_stack: techArray,
          github_url: projGithubUrl,
          live_url: projLiveUrl,
          featured: projFeatured,
        },
        currentDeepDive: { notes: projNotes },
      }
    }
    let parsedC: Record<string, unknown> = {}
    let parsedD: Record<string, unknown> = {}
    try {
      parsedC = JSON.parse(rawContent) as Record<string, unknown>
    } catch {
      parsedC = {}
    }
    try {
      parsedD = JSON.parse(rawDeepDive) as Record<string, unknown>
    } catch {
      parsedD = {}
    }
    return { currentContent: parsedC, currentDeepDive: parsedD }
  }, [
    activeType,
    expHighlights,
    expDeepHighlights,
    eduGpa,
    eduDegree,
    eduInstitution,
    eduHonours,
    projTechStack,
    projGithubUrl,
    projLiveUrl,
    projFeatured,
    projNotes,
    rawContent,
    rawDeepDive,
  ])

  const handleToggleRawJson = (nextShow: boolean) => {
    if (nextShow) {
      if (["experience", "education", "project"].includes(activeType)) {
        const { currentContent, currentDeepDive } = getVisualPayloads()
        setRawContent(JSON.stringify(currentContent, null, 2))
        setRawDeepDive(JSON.stringify(currentDeepDive, null, 2))
      }
      setShowRawJson(true)
      return
    }

    // Sync edited Raw JSON back into visual form fields so edits are never silently lost
    if (["experience", "education", "project"].includes(activeType)) {
      let parsedC: Record<string, unknown>
      let parsedD: Record<string, unknown>
      try {
        parsedC = JSON.parse(rawContent || "{}") as Record<string, unknown>
      } catch {
        addToast("Fix invalid Content JSON before switching to Visual Form.", "error")
        return
      }
      try {
        parsedD = JSON.parse(rawDeepDive || "{}") as Record<string, unknown>
      } catch {
        addToast("Fix invalid Deep Dive JSON before switching to Visual Form.", "error")
        return
      }

      if (activeType === "experience") {
        setExpHighlights(asStringArray(parsedC.highlights))
        setExpDeepHighlights(asStringArray(parsedD.highlights))
      } else if (activeType === "education") {
        setEduGpa(asString(parsedC.gpa) || asString(parsedD.gpa))
        setEduDegree(asString(parsedD.degree))
        setEduInstitution(asString(parsedD.institution))
        setEduHonours(asString(parsedD.honours))
      } else if (activeType === "project") {
        setProjTechStack(asStringArray(parsedC.tech_stack ?? parsedC.techStack).join(", "))
        setProjGithubUrl(asString(parsedC.github_url ?? parsedC.githubUrl))
        setProjLiveUrl(asString(parsedC.live_url ?? parsedC.liveUrl))
        setProjFeatured(Boolean(parsedC.featured))
        setProjNotes(asString(parsedD.notes))
      }
    }
    setShowRawJson(false)
  }

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      let finalContent: Json
      let finalDeepDive: Json

      if (showRawJson) {
        try {
          finalContent = JSON.parse(rawContent || "{}") as Json
        } catch {
          addToast("Content JSON syntax is invalid.", "error")
          setIsSubmitting(false)
          return
        }
        try {
          finalDeepDive = JSON.parse(rawDeepDive || "{}") as Json
        } catch {
          addToast("Deep Dive JSON syntax is invalid.", "error")
          setIsSubmitting(false)
          return
        }
      } else {
        const { currentContent, currentDeepDive } = getVisualPayloads()
        finalContent = currentContent as Json
        finalDeepDive = currentDeepDive as Json
      }

      await onSubmit({
        type: activeType || "custom",
        title: itemTitle,
        subtitle: subtitle || null,
        date_range: dateRange || null,
        order_val: Number.isFinite(Number(orderVal)) ? Number(orderVal) : 0,
        content: finalContent,
        deep_dive: finalDeepDive,
      })

      addToast("Entry saved successfully", "success")
      router.push("/admin/detailed-items")
      router.refresh()
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to save entry.",
        "error"
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-36 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => router.push("/admin/detailed-items")}
            className="p-2.5 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-xl transition-all cursor-pointer"
            title="Back to Detailed Items"
            aria-label="Back to Detailed Items"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </button>
          <div>
            <div className="flex items-center flex-wrap gap-2">
              <h1 className="text-xl sm:text-2xl font-display text-white">{title}</h1>
              <DatabaseBadge />
            </div>
            <p className="text-xs text-white/50 mt-0.5">
              Manage detailed resume, education, or project database entry.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-6">
        <BasicInfoFields
          type={type}
          setType={setType}
          customType={customType}
          setCustomType={setCustomType}
          itemTitle={itemTitle}
          setItemTitle={setItemTitle}
          subtitle={subtitle}
          setSubtitle={setSubtitle}
          dateRange={dateRange}
          setDateRange={setDateRange}
          orderVal={orderVal}
          setOrderVal={setOrderVal}
        />

        {!showRawJson && (
          <TypePayloadEditor
            activeType={activeType}
            expHighlights={expHighlights}
            setExpHighlights={setExpHighlights}
            expDeepHighlights={expDeepHighlights}
            setExpDeepHighlights={setExpDeepHighlights}
            eduGpa={eduGpa}
            setEduGpa={setEduGpa}
            eduDegree={eduDegree}
            setEduDegree={setEduDegree}
            eduInstitution={eduInstitution}
            setEduInstitution={setEduInstitution}
            eduHonours={eduHonours}
            setEduHonours={setEduHonours}
            projTechStack={projTechStack}
            setProjTechStack={setProjTechStack}
            projGithubUrl={projGithubUrl}
            setProjGithubUrl={setProjGithubUrl}
            projLiveUrl={projLiveUrl}
            setProjLiveUrl={setProjLiveUrl}
            projFeatured={projFeatured}
            setProjFeatured={setProjFeatured}
            projNotes={projNotes}
            setProjNotes={setProjNotes}
          />
        )}

        <RawJsonEditor
          showRawJson={showRawJson}
          setShowRawJson={handleToggleRawJson}
          rawContent={rawContent}
          setRawContent={setRawContent}
          rawDeepDive={rawDeepDive}
          setRawDeepDive={setRawDeepDive}
        />

        <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => router.push("/admin/detailed-items")}
            aria-label="Cancel and return to Detailed Items"
            className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            aria-label={isSubmitting ? "Saving entry..." : "Save Entry"}
            className="flex items-center gap-2 px-6 py-2.5 bg-lume-primary text-black font-bold rounded-xl hover:bg-lume-primary/90 transition-all active:scale-95 disabled:opacity-50 text-xs uppercase tracking-wider shadow-[0_0_20px_color-mix(in_srgb,var(--lume-primary)_25%,transparent)] cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-3.5" aria-hidden="true" />
            )}
            <span>{isSubmitting ? "Saving..." : "Save Entry"}</span>
          </button>
        </div>
      </form>
    </div>
  )
}
