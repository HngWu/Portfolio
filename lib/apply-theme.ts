import type { ThemeId, ViewMode } from "@/store/useThemeStore"

const THEME_TOKENS: Record<Exclude<ThemeId, "legacy">, Record<string, string>> = {
  emerald: {
    "--lume-primary": "#D4AF37",
    "--lume-secondary": "#0F6B4F",
    "--lume-tertiary": "#3E3A1D",
    "--lume-warm": "#D4AF37",
    "--mode-accent": "#D4AF37",
    "--mode-accent-bright": "#E8D27A",
    "--mode-accent-deep": "#3E3A1D",
    "--mode-accent-soft": "#0F6B4F",
    "--mode-text-accent": "#E8D27A",
    "--mode-glow-rgb": "212, 175, 55",
    "--mode-bg-tint": "rgba(15, 107, 79, 0.12)",
    "--mode-secondary-amethyst": "#3E3A1D",
    "--mode-secondary-ember": "#D4AF37",
    "--mode-secondary-laser": "#0F6B4F",
    "--mode-secondary-quantum": "#3E3A1D",
    "--bg-void": "#0B2E20",
    "--bg-elevated": "#1C1C24",
    "--bg-overlay": "#1C1C24",
    "--background": "#0B2E20",
    "--foreground": "#F3F0DF",
    "--card": "#102A20",
    "--card-foreground": "#F3F0DF",
    "--popover": "#102A20",
    "--popover-foreground": "#F3F0DF",
    "--primary": "#D4AF37",
    "--primary-foreground": "#0B2E20",
    "--ring": "#D4AF37",
    "--text-accent": "#D4AF37",
    "--glass-surface-bg": "rgba(11, 46, 32, 0.82)",
    "--lume-glow-sm": "0 0 12px rgba(212, 175, 55, 0.18)",
    "--lume-glow-md": "0 0 32px rgba(15, 107, 79, 0.28)",
    "--lume-glow-lg": "0 0 64px rgba(15, 107, 79, 0.2)",
    "--lume-glow-xl": "0 0 120px rgba(11, 46, 32, 0.36)",
  },
  frozen: {
    "--lume-primary": "#09BBC8",
    "--lume-secondary": "#405FFA",
    "--lume-tertiary": "#3B3664",
    "--lume-warm": "#D9FCED",
    "--mode-accent": "#09BBC8",
    "--mode-accent-bright": "#D9FCED",
    "--mode-accent-deep": "#3B3664",
    "--mode-accent-soft": "#405FFA",
    "--mode-text-accent": "#D9FCED",
    "--mode-glow-rgb": "9, 187, 200",
    "--mode-bg-tint": "rgba(64, 95, 250, 0.12)",
    "--mode-secondary-amethyst": "#3B3664",
    "--mode-secondary-ember": "#09BBC8",
    "--mode-secondary-laser": "#405FFA",
    "--mode-secondary-quantum": "#3B3664",
    "--bg-void": "#07240F",
    "--bg-elevated": "#102E28",
    "--bg-overlay": "#163C38",
    "--background": "#07240F",
    "--foreground": "#D9FCED",
    "--card": "#0B2C1C",
    "--card-foreground": "#D9FCED",
    "--popover": "#0B2C1C",
    "--popover-foreground": "#D9FCED",
    "--primary": "#09BBC8",
    "--primary-foreground": "#07240F",
    "--ring": "#09BBC8",
    "--text-accent": "#09BBC8",
    "--glass-surface-bg": "rgba(7, 36, 15, 0.84)",
    "--lume-glow-sm": "0 0 12px rgba(9, 187, 200, 0.2)",
    "--lume-glow-md": "0 0 32px rgba(64, 95, 250, 0.24)",
    "--lume-glow-lg": "0 0 64px rgba(9, 187, 200, 0.18)",
    "--lume-glow-xl": "0 0 120px rgba(59, 54, 100, 0.3)",
  },
}

const LEGACY_QUICK_TOKENS: Record<string, string> = {
  "--lume-primary": "#FFB44A",
  "--lume-secondary": "#8E44AD",
  "--lume-tertiary": "#7A5E12",
  "--lume-warm": "#FFB44A",
  "--mode-accent": "#FFB44A",
  "--mode-accent-bright": "#FFE875",
  "--mode-accent-deep": "#7A5E12",
  "--mode-accent-soft": "#C7B2E0",
  "--mode-text-accent": "#FFE875",
  "--mode-glow-rgb": "255, 180, 74",
  "--mode-bg-tint": "rgba(142, 68, 173, 0.045)",
  "--mode-primary": "#E8A838",
  "--mode-primary-bright": "#FFD95A",
  "--mode-secondary-amethyst": "#8E44AD",
  "--mode-secondary-ember": "#E8A838",
  "--mode-secondary-laser": "#C7B2E0",
  "--mode-secondary-quantum": "#38234F",
  "--text-accent": "#FFB44A",
  "--primary": "#FFB44A",
  "--ring": "#FFB44A",
  "--lume-glow-sm": "0 0 12px rgba(255, 180, 74, 0.18)",
  "--lume-glow-md": "0 0 32px rgba(142, 68, 173, 0.2)",
  "--lume-glow-lg": "0 0 64px rgba(142, 68, 173, 0.14)",
  "--lume-glow-xl": "0 0 120px rgba(56, 35, 79, 0.2)",
}

const LEGACY_DEEP_TOKENS: Record<string, string> = {
  "--lume-primary": "#4AFFB4",
  "--lume-secondary": "#4A8FFF",
  "--lume-tertiary": "#FF4A8F",
  "--lume-warm": "#FFB44A",
  "--mode-accent": "#4A8FFF",
  "--mode-accent-bright": "#6AFFFF",
  "--mode-accent-deep": "#0c0a1a",
  "--mode-accent-soft": "#6A0DAD",
  "--mode-text-accent": "#8FB8FF",
  "--mode-glow-rgb": "74, 143, 255",
  "--mode-bg-tint": "rgba(74, 143, 255, 0.05)",
  "--mode-primary": "#2563EB",
  "--mode-primary-bright": "#6AFFFF",
  "--mode-secondary-amethyst": "#8E44AD",
  "--mode-secondary-ember": "#E67E22",
  "--mode-secondary-laser": "#F97316",
  "--mode-secondary-quantum": "#7C3AED",
  "--text-accent": "#4AFFB4",
  "--primary": "#4AFFB4",
  "--ring": "#4AFFB4",
  "--lume-glow-sm": "0 0 12px rgba(74, 255, 180, 0.15)",
  "--lume-glow-md": "0 0 32px rgba(74, 255, 180, 0.20)",
  "--lume-glow-lg": "0 0 64px rgba(74, 255, 180, 0.12)",
  "--lume-glow-xl": "0 0 120px rgba(74, 255, 180, 0.08)",
}

const ACCENT_TOKEN_KEYS = [
  "--lume-primary",
  "--lume-secondary",
  "--lume-tertiary",
  "--lume-warm",
  "--mode-accent",
  "--mode-accent-bright",
  "--mode-accent-deep",
  "--mode-accent-soft",
  "--mode-text-accent",
  "--mode-glow-rgb",
  "--mode-primary",
  "--mode-primary-bright",
  "--mode-secondary-amethyst",
  "--mode-secondary-ember",
  "--mode-secondary-laser",
  "--mode-secondary-quantum",
  "--text-accent",
  "--primary",
  "--ring",
  "--lume-glow-sm",
  "--lume-glow-md",
  "--lume-glow-lg",
  "--lume-glow-xl",
] as const

const ALL_THEME_TOKEN_KEYS = [...new Set([
  ...Object.keys(THEME_TOKENS.emerald),
  ...Object.keys(LEGACY_QUICK_TOKENS),
  ...Object.keys(LEGACY_DEEP_TOKENS),
])]

export function getThemeTokens(theme: ThemeId, mode: ViewMode): Record<string, string> {
  const tokens = theme === "legacy" ? {} : { ...THEME_TOKENS[theme] }
  if (theme === "legacy") Object.assign(tokens, mode === "quick" ? LEGACY_QUICK_TOKENS : LEGACY_DEEP_TOKENS)

  if (theme === "emerald") {
    tokens["--mode-accent"] = mode === "quick" ? "#D4AF37" : "#0F6B4F"
    tokens["--mode-accent-bright"] = mode === "quick" ? "#E8D27A" : "#48A987"
    tokens["--mode-text-accent"] = mode === "quick" ? "#E8D27A" : "#48A987"
    tokens["--mode-glow-rgb"] = mode === "quick" ? "212, 175, 55" : "15, 107, 79"
  } else if (theme === "frozen") {
    tokens["--mode-accent"] = mode === "quick" ? "#405FFA" : "#09BBC8"
    tokens["--mode-accent-bright"] = mode === "quick" ? "#9EABFF" : "#D9FCED"
    tokens["--mode-text-accent"] = mode === "quick" ? "#9EABFF" : "#D9FCED"
    tokens["--mode-glow-rgb"] = mode === "quick" ? "64, 95, 250" : "9, 187, 200"
  }

  return tokens
}

export function getThemeAccentStyle(theme: ThemeId, mode: ViewMode): Record<string, string> {
  const tokens = getThemeTokens(theme, mode)
  const style: Record<string, string> = {}
  for (const key of ACCENT_TOKEN_KEYS) {
    const value = tokens[key]
    if (value) style[key] = value
  }
  return style
}

export function applyThemeToDocument(theme: ThemeId, mode: ViewMode): void {
  if (typeof document === "undefined") return

  const root = document.documentElement
  for (const key of ALL_THEME_TOKEN_KEYS) root.style.removeProperty(key)

  const tokens = getThemeTokens(theme, mode)
  root.dataset.theme = theme
  root.dataset.mode = mode
  for (const [key, value] of Object.entries(tokens)) root.style.setProperty(key, value)
}
