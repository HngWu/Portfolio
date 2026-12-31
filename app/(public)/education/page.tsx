import type { Metadata } from "next"
import { getPortfolioContent } from "@/lib/content/portfolio"
import { EducationMap } from "@/components/education/EducationMap"

export const metadata: Metadata = {
  title: "Education",
  description:
    "Interactive Singapore education atlas tracing academic milestones from Peiying Primary School to Nanyang Polytechnic and NUS.",
}

export const revalidate = 3600

export default async function EducationPage() {
  const { education } = await getPortfolioContent()

  return (
    <main className="w-screen h-[100dvh] relative overflow-hidden bg-[#050505]">
      {/* Full-Viewport Interactive Geographic Education Journey Map */}
      <EducationMap education={education} fullViewport={true} />
    </main>
  )
}
