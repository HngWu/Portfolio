import { DetailShell } from "@/components/detail/DetailShell"
import { AwardsShowcaseClient } from "@/components/awards/AwardsShowcaseClient"
import { getPortfolioContent } from "@/lib/content/portfolio"

export const revalidate = 3600

export default async function AwardsPage() {
  const { awards } = await getPortfolioContent()

  return (
    <DetailShell typeLabel="RECOGNITION" title="Awards & Honours" descriptor="Competitions, scholarships, and milestones.">
      <AwardsShowcaseClient awards={awards} />
    </DetailShell>
  )
}
