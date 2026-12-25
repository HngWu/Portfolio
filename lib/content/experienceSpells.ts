import type { ParsedExperience } from "@/lib/content/portfolio"

export type SpellIngredientIconKey =
  | "server"
  | "database"
  | "workflow"
  | "container"
  | "chart"
  | "flask"
  | "search"
  | "file"
  | "bug"
  | "globe"
  | "code"
  | "terminal"
  | "layers"
  | "cpu"

export interface SpellIngredient {
  name: string
  category: string
  iconKey?: SpellIngredientIconKey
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
  shortLabel: string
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
    shortLabel: "DBS",
    ingredients: [
      { name: "Java Spring Boot", category: "Backend", iconKey: "server" },
      { name: "MariaDB & Liquibase", category: "Database", iconKey: "database" },
      { name: "Jenkins & OpenShift", category: "CI/CD", iconKey: "workflow" },
      { name: "Adobe Analytics & Target", category: "Analytics", iconKey: "chart" },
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
    shortLabel: "TTP",
    ingredients: [
      { name: "UAT & SIT Testing", category: "QA", iconKey: "flask" },
      { name: "System Debugging", category: "Diagnostics", iconKey: "search" },
      { name: "Technical Documentation", category: "Runbooks", iconKey: "file" },
      { name: "Defect Management", category: "SLA & Triage", iconKey: "bug" },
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
  const keywords: { name: string; category: string; iconKey: SpellIngredientIconKey }[] = [
    { name: "Java", category: "Language", iconKey: "server" },
    { name: "Spring Boot", category: "Backend", iconKey: "server" },
    { name: "MariaDB", category: "Database", iconKey: "database" },
    { name: "PostgreSQL", category: "Database", iconKey: "database" },
    { name: "Python", category: "Language", iconKey: "code" },
    { name: "Docker", category: "DevOps", iconKey: "container" },
    { name: "TypeScript", category: "Language", iconKey: "code" },
    { name: "React", category: "Frontend", iconKey: "globe" },
    { name: "Next.js", category: "Full-Stack", iconKey: "globe" },
    { name: "UAT", category: "Testing", iconKey: "flask" },
    { name: "SIT", category: "Testing", iconKey: "flask" },
    { name: "Debugging", category: "Analysis", iconKey: "search" },
    { name: "Documentation", category: "Runbooks", iconKey: "file" },
  ]

  keywords.forEach((kw) => {
    if (textBlob.toLowerCase().includes(kw.name.toLowerCase())) {
      derivedIngredients.push({ name: kw.name, category: kw.category, iconKey: kw.iconKey })
    }
  })

  if (derivedIngredients.length === 0) {
    derivedIngredients.push(
      { name: "Software Engineering", category: "Core", iconKey: "code" },
      { name: "System Support", category: "Operations", iconKey: "terminal" }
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

  const realmName = exp.company || handcrafted?.realm || "Organization"
  const deriveShortLabel = (name: string): string => {
    const words = name.replace(/[^a-zA-Z0-9\s]/g, "").trim().split(/\s+/).filter(Boolean)
    if (words.length >= 2) {
      return words.slice(0, 3).map((w) => w[0]).join("").toUpperCase()
    }
    return name.slice(0, 3).toUpperCase() || "EXP"
  }

  return {
    id: exp.id || `spell-${index}`,
    spellName: handcrafted?.spellName || fallbackTitle,
    realm: realmName,
    era: exp.date || handcrafted?.era || "Present",
    school: handcrafted?.school || fallbackSchool,
    tier: handcrafted?.tier || fallbackTier,
    sigilType: handcrafted?.sigilType || defaultSigil,
    shortLabel: handcrafted?.shortLabel || deriveShortLabel(realmName),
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
