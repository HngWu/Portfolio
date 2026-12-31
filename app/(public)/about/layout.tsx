import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "About",
  description:
    "Background, engineering timeline, WorldSkills milestones, and technical philosophy of Tan Hng Wu.",
}

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children
}
