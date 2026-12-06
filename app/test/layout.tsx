import type { Metadata } from "next"
import type * as React from "react"

export const metadata: Metadata = {
  title: "Monolith Lab",
  robots: { index: false, follow: false },
}

export default function TestLabLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
