"use client"

import dynamic from "next/dynamic"
import { Loader2 } from "lucide-react"

export const LazyCodeMirror = dynamic(
  () => import("@uiw/react-codemirror"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[240px] w-full flex items-center justify-center gap-2 text-xs font-mono text-white/40 bg-black/50">
        <Loader2 className="size-4 animate-spin text-lume-primary" />
        <span>Loading code editor...</span>
      </div>
    ),
  }
)
