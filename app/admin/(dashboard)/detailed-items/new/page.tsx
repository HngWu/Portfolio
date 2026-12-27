"use client"

import * as React from "react"
import { createDetailedItem, type DetailedItemInsert, type DetailedItemUpdate } from "@/app/actions/detailed-items"
import { DetailedItemForm } from "@/components/admin/DetailedItemForm"

export default function NewDetailedItemPage() {
  const handleSubmit = async (data: DetailedItemInsert | DetailedItemUpdate) => {
    await createDetailedItem(data as DetailedItemInsert)
  }

  return (
    <DetailedItemForm
      title="Create Detailed Item"
      onSubmit={handleSubmit}
    />
  )
}
