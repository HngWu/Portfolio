"use client"

import * as React from "react"
import {
  Server,
  Database,
  Workflow,
  BarChart3,
  FlaskConical,
  SearchCode,
  FileText,
  Bug,
  Code2,
  Terminal,
  Cpu,
  Layers,
  Container,
  Globe,
} from "lucide-react"
import type { SpellIngredientIconKey } from "@/lib/content/experienceSpells"

interface SpellIngredientIconProps {
  iconKey?: SpellIngredientIconKey
  name?: string
  className?: string
}

function inferIconKey(name = ""): SpellIngredientIconKey {
  const n = name.toLowerCase()
  if (n.includes("spring") || n.includes("java") || n.includes("backend") || n.includes("python")) return "server"
  if (n.includes("maria") || n.includes("mongo") || n.includes("postgres") || n.includes("sql") || n.includes("liquibase") || n.includes("data")) return "database"
  if (n.includes("jenkins") || n.includes("openshift") || n.includes("ci/cd") || n.includes("pipeline")) return "workflow"
  if (n.includes("docker") || n.includes("container") || n.includes("kubernetes")) return "container"
  if (n.includes("adobe") || n.includes("analytics") || n.includes("target") || n.includes("a/b")) return "chart"
  if (n.includes("uat") || n.includes("sit") || n.includes("test")) return "flask"
  if (n.includes("debug") || n.includes("diagnostic") || n.includes("log")) return "search"
  if (n.includes("doc") || n.includes("sop") || n.includes("runbook")) return "file"
  if (n.includes("defect") || n.includes("bug") || n.includes("issue")) return "bug"
  if (n.includes("react") || n.includes("next") || n.includes("web")) return "globe"
  if (n.includes("typescript") || n.includes("code") || n.includes("software")) return "code"
  if (n.includes("support") || n.includes("ops") || n.includes("terminal")) return "terminal"
  if (n.includes("architecture") || n.includes("system")) return "layers"
  return "cpu"
}

export function SpellIngredientIcon({
  iconKey,
  name,
  className = "size-3.5 text-[var(--mode-accent,#4affb4)]",
}: SpellIngredientIconProps) {
  const resolved = iconKey || inferIconKey(name)

  switch (resolved) {
    case "server":
      return <Server className={className} />
    case "database":
      return <Database className={className} />
    case "workflow":
      return <Workflow className={className} />
    case "container":
      return <Container className={className} />
    case "chart":
      return <BarChart3 className={className} />
    case "flask":
      return <FlaskConical className={className} />
    case "search":
      return <SearchCode className={className} />
    case "file":
      return <FileText className={className} />
    case "bug":
      return <Bug className={className} />
    case "globe":
      return <Globe className={className} />
    case "code":
      return <Code2 className={className} />
    case "terminal":
      return <Terminal className={className} />
    case "layers":
      return <Layers className={className} />
    default:
      return <Cpu className={className} />
  }
}
