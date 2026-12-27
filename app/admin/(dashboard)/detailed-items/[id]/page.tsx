"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { getDetailedItem, updateDetailedItem, type DetailedItemRow, type DetailedItemUpdate } from "@/app/actions/detailed-items"
import { DetailedItemForm } from "@/components/admin/DetailedItemForm"
import { useDatabaseStore } from "@/store/useDatabaseStore"
import { useToastStore } from "@/store/useToastStore"

export default function EditDetailedItemPage() {
  const params = useParams()
  const id = params.id as string
  const dataVersion = useDatabaseStore((s) => s.dataVersion)
  const addToast = useToastStore((s) => s.addToast)
  const [item, setItem] = React.useState<DetailedItemRow | null>(null)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    let isMounted = true
    async function load() {
      try {
        const data = await getDetailedItem(id)
        if (isMounted) {
          setItem(data)
          setLoadError(null)
        }
      } catch (err) {
        if (isMounted) {
          const msg = err instanceof Error ? err.message : "Failed to load item."
          setLoadError(msg)
          addToast(msg, "error")
        }
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    void load()
    return () => {
      isMounted = false
    }
  }, [id, dataVersion, addToast])

  const handleSubmit = async (updates: DetailedItemUpdate) => {
    await updateDetailedItem(id, updates)
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="size-8 border-2 border-lume-primary/20 border-t-lume-primary rounded-full animate-spin" />
        <span className="text-xs font-mono text-white/45">Loading entry...</span>
      </div>
    )
  }

  if (loadError || !item) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <h1 className="text-xl font-display text-white">
          {loadError ? "Could not load entry" : "Item not found"}
        </h1>
        <p className="text-xs font-mono text-white/50">
          {loadError || `No detailed item with ID "${id}" exists in the active database.`}
        </p>
        <Link
          href="/admin/detailed-items"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-white/80 hover:text-white transition-colors"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Detailed Items</span>
        </Link>
      </div>
    )
  }

  return (
    <DetailedItemForm
      title={`Edit ${item.title}`}
      initialData={item}
      onSubmit={handleSubmit}
    />
  )
}
