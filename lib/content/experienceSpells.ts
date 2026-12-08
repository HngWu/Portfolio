import type { ParsedExperience } from "@/lib/content/portfolio"

export interface SpellIngredient {
  name: string
  category: string
  symbol?: string
}

export interface SpellVerse {
  lead: string
  verse: string
}

export interface SpellEffect {
  rune: string
  outcome: string
  metric?: string
}

export interface SpellData {
  id: string
  spellName: string
  realm: string
  era: string
  school: string
  tier: string
  sigilType: "conjuration" | "transmutation" | "alchemy" | "enchantment"
  logoType?: "dbs" | "ttp" | "default"
  logoUrl?: string
  ingredients: SpellIngredient[]
  incantation: SpellVerse[]
  effects: SpellEffect[]
}

export const HANDCRAFTED_SPELLS: Record<string, Partial<SpellData>> = {
  "dbs-bank": {
    spellName: "Software Engineer Intern",
    realm: "DBS Bank",
    era: "Apr 2025 - Mar 2026",
    school: "Enterprise & Fintech",
    tier: "Full-Stack & Cloud Architecture",
    sigilType: "transmutation",
    logoType: "dbs",
    logoUrl: "/images/experience/dbs-bank.svg",
    ingredients: [
      { name: "Java Spring Boot", category: "Backend Architecture", symbol: "⚡" },
      { name: "MariaDB & Liquibase", category: "Database & Migration", symbol: "💎" },
      { name: "Jenkins & OpenShift", category: "CI/CD & Cloud Deployments", symbol: "⚙️" },
      { name: "Adobe Analytics & Target", category: "A/B Testing & Tracking", symbol: "📊" },
    ],
    incantation: [
      {
        lead: "Database Migration:",
        verse: "Migrated the Martech Request Portal from MongoDB to MariaDB, replacing direct database calls with Java Spring Boot REST APIs and Liquibase schema versioning for reproducible multi-environment deployments."
      },
      {
        lead: "CI/CD Automation:",
        verse: "Engineered Jenkins delivery pipelines on OpenShift, enabling fully automated multi-environment deployments with zero manual intervention and consistent release cadence."
      },
      {
        lead: "A/B Testing & Analytics:",
        verse: "Led a full-page revamp experiment on the TSP platform using Adobe Target for variant delivery and Adobe Analytics to track user engagement and drive data-informed design decisions."
      },
      {
        lead: "Performance Optimization:",
        verse: "Optimized high-volume spreadsheet modules handling large enterprise datasets using efficient data structures, reducing load times on data-heavy screens."
      }
    ],
    effects: [
      {
        rune: "✓",
        outcome: "Zero-downtime database migration from MongoDB to MariaDB with full data and transaction integrity",
        metric: "Migration"
      },
      {
        rune: "✓",
        outcome: "Performance uplift on high-data spreadsheet modules via data structure optimisation",
        metric: "Optimised"
      },
      {
        rune: "✓",
        outcome: "Data-driven full-page A/B experiment on TSP platform tracked and measured via Adobe Analytics",
        metric: "A/B Tested"
      }
    ]
  },
  "ttp": {
    spellName: "IT Application Support Engineer",
    realm: "To The Point Pte Ltd",
    era: "Sep 2024 - Present",
    school: "IT Systems Support",
    tier: "Quality Assurance & Debugging",
    sigilType: "transmutation",
    logoType: "ttp",
    logoUrl: "/images/experience/to-the-point.png",
    ingredients: [
      { name: "UAT & SIT Testing", category: "Quality Assurance", symbol: "🧪" },
      { name: "System Debugging", category: "Diagnostics & Analysis", symbol: "🔍" },
      { name: "Technical Documentation", category: "SOPs & Test Runbooks", symbol: "📝" },
      { name: "Defect Management", category: "Issue Resolution & SLA", symbol: "🐞" },
    ],
    incantation: [
      {
        lead: "Testing & Validation:",
        verse: "Executed comprehensive User Acceptance Testing (UAT) and System Integration Testing (SIT) for enterprise client releases."
      },
      {
        lead: "Issue Debugging:",
        verse: "Investigated system anomalies, analyzed application logs, and reproduced edge-case defects for rapid resolution."
      },
      {
        lead: "Technical Documentation:",
        verse: "Authored and maintained technical documentation, standard operating procedures (SOPs), and user troubleshooting runbooks."
      },
      {
        lead: "Incident Support:",
        verse: "Monitored production support queues, maintained SLA compliance, and coordinated resolution workflows."
      }
    ],
    effects: [
      {
        rune: "✓",
        outcome: "Achieved zero regression escapes across production SIT & UAT release cycles",
        metric: "Zero Escapes"
      },
      {
        rune: "✓",
        outcome: "Accelerated defect reproduction turnaround time through detailed log forensics and structured reporting",
        metric: "+50% Resolution"
      },
      {
        rune: "✓",
        outcome: "Authored complete SOP and testing documentation suite adopted as team standard",
        metric: "Standard SOP"
      }
    ]
  }
}

export function toSpellData(exp: ParsedExperience, index: number, total: number): SpellData {
  const normCompany = (exp.company || "").toLowerCase()
  const normRole = (exp.role || "").toLowerCase()
  const expId = (exp.id || "").toLowerCase()

  const matchedKey = Object.keys(HANDCRAFTED_SPELLS).find(
    (k) =>
      normCompany.includes(k) ||
      expId.includes(k) ||
      (k === "dbs-bank" && (normCompany.includes("dbs") || normCompany.includes("bank"))) ||
      (k === "ttp" && (normCompany.includes("ttp") || normCompany.includes("to the point") || normRole.includes("support") || expId.includes("ttp")))
  )
  const handcrafted = matchedKey ? HANDCRAFTED_SPELLS[matchedKey] : null

  const fallbackTitle = exp.role || "Software Engineer"
  const fallbackSchool = "Software Engineering"
  const fallbackTier = total > 0 ? `Role ${index + 1} of ${total}` : `Role ${index + 1}`

  // Derive ingredients from highlights or text
  const derivedIngredients: SpellIngredient[] = []
  const textBlob = `${exp.role || ""} ${exp.company || ""} ${(exp.highlights || []).join(" ")} ${(exp.deepDiveHighlights || []).join(" ")}`
  const keywords: { name: string; category: string; symbol: string }[] = [
    { name: "Java", category: "Language", symbol: "☕" },
    { name: "Spring Boot", category: "Backend Framework", symbol: "🌱" },
    { name: "MariaDB", category: "Database", symbol: "💎" },
    { name: "PostgreSQL", category: "Database", symbol: "🐘" },
    { name: "Python", category: "Language", symbol: "🐍" },
    { name: "Docker", category: "DevOps", symbol: "🐳" },
    { name: "TypeScript", category: "Language", symbol: "🔷" },
    { name: "React", category: "Frontend", symbol: "⚛️" },
    { name: "Next.js", category: "Full-Stack", symbol: "▲" },
    { name: "UAT", category: "Testing", symbol: "🧪" },
    { name: "SIT", category: "Testing", symbol: "🧪" },
    { name: "Debugging", category: "Analysis", symbol: "🔍" },
    { name: "Documentation", category: "Documentation", symbol: "📝" },
  ]

  keywords.forEach((kw) => {
    if (textBlob.toLowerCase().includes(kw.name.toLowerCase())) {
      derivedIngredients.push({ name: kw.name, category: kw.category, symbol: kw.symbol })
    }
  })

  if (derivedIngredients.length === 0) {
    derivedIngredients.push(
      { name: "Software Engineering", category: "Core Domain", symbol: "💻" },
      { name: "System Support", category: "Operations", symbol: "⚙️" }
    )
  }

  const incantation: SpellVerse[] = (exp.highlights || []).map((h) => {
    const firstSpaceIdx = h.indexOf(" ")
    const firstWord = firstSpaceIdx === -1 ? h : h.slice(0, firstSpaceIdx)
    const restOfSentence = firstSpaceIdx === -1 ? h : h.slice(firstSpaceIdx + 1)
    return {
      lead: firstWord ? `${firstWord}:` : "Key Contribution:",
      verse: restOfSentence
    }
  })

  const effects: SpellEffect[] = (
    exp.deepDiveHighlights && exp.deepDiveHighlights.length > 0
      ? exp.deepDiveHighlights
      : exp.highlights || []
  ).slice(0, 3).map((dh) => ({
    rune: "✓",
    outcome: dh,
    metric: "Key Outcome"
  }))

  const sigils: Array<"conjuration" | "transmutation" | "alchemy" | "enchantment"> = [
    "transmutation",
    "alchemy",
    "enchantment",
    "conjuration"
  ]
  const defaultSigil = sigils[index % sigils.length]

  return {
    id: exp.id || `spell-${index}`,
    spellName: handcrafted?.spellName || fallbackTitle,
    realm: exp.company || handcrafted?.realm || "Organization",
    era: exp.date || handcrafted?.era || "Present",
    school: handcrafted?.school || fallbackSchool,
    tier: handcrafted?.tier || fallbackTier,
    sigilType: handcrafted?.sigilType || defaultSigil,
    logoType: handcrafted?.logoType || (
      (exp.id || "").toLowerCase().includes("dbs") || (exp.company || "").toLowerCase().includes("dbs")
        ? "dbs"
        : (exp.id || "").toLowerCase().includes("ttp") || (exp.company || "").toLowerCase().includes("point")
        ? "ttp"
        : "default"
    ),
    logoUrl: handcrafted?.logoUrl || (
      (exp.id || "").toLowerCase().includes("dbs") || (exp.company || "").toLowerCase().includes("dbs")
        ? "/images/experience/dbs-bank.svg"
        : (exp.id || "").toLowerCase().includes("ttp") || (exp.company || "").toLowerCase().includes("point")
        ? "/images/experience/to-the-point.png"
        : undefined
    ),
    ingredients: handcrafted?.ingredients || derivedIngredients,
    incantation: (handcrafted?.incantation && handcrafted.incantation.length > 0)
      ? handcrafted.incantation
      : (incantation.length > 0 ? incantation : [{ lead: "Responsibilities:", verse: "Executed engineering deliverables with precision and high performance." }]),
    effects: (handcrafted?.effects && handcrafted.effects.length > 0)
      ? handcrafted.effects
      : (effects.length > 0 ? effects : [{ rune: "✓", outcome: "Delivered key engineering milestones on schedule", metric: "Verified" }])
  }
}
