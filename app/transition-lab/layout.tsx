import type { Metadata } from "next"
import type * as React from "react"

export const metadata: Metadata = {
  title: "Transition Matrix Lab",
  robots: { index: false, follow: false },
}

export default function TransitionLabLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
