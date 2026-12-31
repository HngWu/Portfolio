import type { Metadata } from "next"
import { getPortfolioContent } from "@/lib/content/portfolio"
import { ExperienceSpellbook } from "@/components/experience/ExperienceSpellbook"

export const metadata: Metadata = {
  title: "Experience",
  description:
    "Interactive experience spellbook covering software engineering internships, enterprise migrations, and application support roles.",
}

export const revalidate = 3600

export default async function ExperiencePage() {
  const { experience } = await getPortfolioContent()

  return (
    <main className="w-screen h-[100dvh] relative overflow-hidden bg-transparent flex flex-col justify-center items-center">
      {/* Immersive 3D Experience Book Highlight */}
      <div className="w-full h-full flex flex-col justify-center items-center px-1.5 sm:px-6 md:px-10 py-1.5 sm:py-5">
        <ExperienceSpellbook experienceList={experience} />
      </div>
    </main>
  )
}
