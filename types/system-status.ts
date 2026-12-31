export type ServiceHealth =
  | "operational"
  | "degraded"
  | "fallback"
  | "offline"
  | "idle"
  | "cached"
  | "unconfigured"

export interface SystemServiceStatus {
  id: "supabase" | "sqlite" | "github"
  label: string
  status: ServiceHealth
  detail: string
  latencyMs: number | null
}

export interface BuildDeployMeta {
  sha: string
  timestamp: string
  isProductionDeploy: boolean
  label: "Last deploy" | "Last build"
}

export interface PublicSystemStatus {
  overall: "operational" | "fallback" | "degraded"
  activeProvider: "supabase" | "sqlite"
  circuitState: "CLOSED" | "OPEN" | "HALF_OPEN"
  services: SystemServiceStatus[]
  deploy: BuildDeployMeta
  searchIndexCount: number
  checkedAt: string
}
