import { getThemeTokens } from "@/lib/apply-theme"
import type { ThemeId, ViewMode } from "@/store/useThemeStore"

const FALLBACK_VOID_BG = "#080808"
export const DEEP_OBSIDIAN_VOID = "#06080E"
const FALLBACK_SURFACE = "#0f0f0f"
const FALLBACK_TEXT = "#ebebeb"

export const THEME_LABELS: Record<ThemeId, string> = {
  legacy: "Classic",
  emerald: "Emerald & Gold",
  frozen: "Frozen Water",
}

export interface ThemeCanvasPalette {
  theme: ThemeId
  themeLabel: string
  mode: ViewMode
  voidBg: string
  voidBgRgb: string
  surface: string
  surfaceRgb: string
  glassBg: string
  primary: string
  primaryRgb: string
  accent: string
  accentRgb: string
  accentBright: string
  accentBrightRgb: string
  accentDeep: string
  accentDeepRgb: string
  accentSoft: string
  accentSoftRgb: string
  secondary: string
  secondaryRgb: string
  glowRgb: string
  text: string
  textRgb: string
  isLight: boolean
}

const PALETTE_CACHE = new Map<string, ThemeCanvasPalette>()
const RGB_CACHE = new Map<string, [number, number, number]>()

/**
 * Parses a #RRGGBB or #RGB hex string into an [r, g, b] tuple.
 * Falls back to [0, 0, 0] for invalid inputs.
 */
export function hexToRgbTuple(hex: string): [number, number, number] {
  const cached = RGB_CACHE.get(hex)
  if (cached) return cached

  let clean = hex.trim()
  if (clean.startsWith("#")) clean = clean.slice(1)
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
  }
  if (clean.length !== 6) {
    return [0, 0, 0]
  }

  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  const tuple: [number, number, number] = [
    Number.isFinite(r) ? r : 0,
    Number.isFinite(g) ? g : 0,
    Number.isFinite(b) ? b : 0,
  ]
  RGB_CACHE.set(hex, tuple)
  return tuple
}

/** Formats a hex color string as an "r, g, b" triplet suitable for rgba(...). */
export function hexToRgbString(hex: string): string {
  const [r, g, b] = hexToRgbTuple(hex)
  return `${r}, ${g}, ${b}`
}

function byteToHex(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, "0")
    .toUpperCase()
}

/** Linearly interpolates between two hex colors, clamping t to [0, 1]. */
export function lerpHex(a: string, b: string, t: number): string {
  const safeT = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0
  const [ar, ag, ab] = hexToRgbTuple(a)
  const [br, bg, bb] = hexToRgbTuple(b)
  return `#${byteToHex(ar + (br - ar) * safeT)}${byteToHex(ag + (bg - ag) * safeT)}${byteToHex(ab + (bb - ab) * safeT)}`
}

function pickHex(value: string | undefined, fallback: string): string {
  if (typeof value === "string" && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim())) {
    return value.trim().toUpperCase()
  }
  return fallback.toUpperCase()
}

/**
 * Resolves a memoized Canvas 2D palette for any (theme, mode) pair using the
 * theme's true --bg-void and --card/--glass-surface-bg tokens (no obsidian crushing).
 */
export function resolveCanvasPalette(
  theme: ThemeId,
  mode: ViewMode
): ThemeCanvasPalette {
  const key = `${theme}:${mode}`
  const cached = PALETTE_CACHE.get(key)
  if (cached) return cached

  const tokens = getThemeTokens(theme, mode)
  const isQuick = mode === "quick"

  const voidBg = isQuick ? pickHex(tokens["--bg-void"], FALLBACK_VOID_BG) : DEEP_OBSIDIAN_VOID
  const voidBgRgb = hexToRgbString(voidBg)
  const surface = pickHex(tokens["--bg-surface"] ?? tokens["--card"], FALLBACK_SURFACE)
  const surfaceRgb = hexToRgbString(surface)
  const glassBg =
    typeof tokens["--glass-surface-bg"] === "string" && tokens["--glass-surface-bg"].trim()
      ? tokens["--glass-surface-bg"].trim()
      : `rgba(${surfaceRgb}, 0.82)`
  const primary = pickHex(tokens["--lume-primary"], isQuick ? "#FFB44A" : "#4AFFB4")
  const accent = pickHex(tokens["--mode-accent"], isQuick ? "#FFB44A" : "#4A8FFF")
  const accentBright = pickHex(tokens["--mode-accent-bright"], isQuick ? "#FFE875" : "#6AFFFF")
  const accentDeep = pickHex(tokens["--mode-accent-deep"], isQuick ? "#7A5E12" : "#0C0A1A")
  const accentSoft = pickHex(tokens["--mode-accent-soft"], isQuick ? "#C7B2E0" : "#6A0DAD")
  const secondary = pickHex(
    tokens["--mode-secondary-amethyst"] ?? tokens["--lume-secondary"],
    "#8E44AD"
  )
  const text = pickHex(tokens["--foreground"], FALLBACK_TEXT)
  const glowRgb =
    typeof tokens["--mode-glow-rgb"] === "string" && tokens["--mode-glow-rgb"].trim()
      ? tokens["--mode-glow-rgb"].trim()
      : hexToRgbString(accent)

  const palette: ThemeCanvasPalette = {
    theme,
    themeLabel: THEME_LABELS[theme],
    mode,
    voidBg,
    voidBgRgb,
    surface,
    surfaceRgb,
    glassBg,
    primary,
    primaryRgb: hexToRgbString(primary),
    accent,
    accentRgb: hexToRgbString(accent),
    accentBright,
    accentBrightRgb: hexToRgbString(accentBright),
    accentDeep,
    accentDeepRgb: hexToRgbString(accentDeep),
    accentSoft,
    accentSoftRgb: hexToRgbString(accentSoft),
    secondary,
    secondaryRgb: hexToRgbString(secondary),
    glowRgb,
    text,
    textRgb: hexToRgbString(text),
    isLight: false,
  }

  PALETTE_CACHE.set(key, palette)
  return palette
}

/**
 * Resolves the exact outgoing and incoming palettes for a mode toggle transition,
 * supporting mixed-theme setups (e.g. emerald quick <-> frozen deep).
 */
export function resolveThemePair(
  fromMode: ViewMode,
  toMode: ViewMode,
  themeByMode: { from: ThemeId; to: ThemeId }
): { from: ThemeCanvasPalette; to: ThemeCanvasPalette } {
  return {
    from: resolveCanvasPalette(themeByMode.from, fromMode),
    to: resolveCanvasPalette(themeByMode.to, toMode),
  }
}

function sanitizeThemeId(value: ThemeId | undefined): ThemeId {
  return value === "emerald" || value === "frozen" || value === "legacy" ? value : "legacy"
}

/**
 * Builds a small inline pre-hydration script executed in <head> before first paint.
 * Respects server-configured admin defaults and localStorage user overrides so the
 * initial loader renders the exact theme's true --bg-void from frame 1.
 */
export function buildPreHydrationThemeScript(
  defaults?: Partial<Record<ViewMode, ThemeId>>
): string {
  const quickDefault = sanitizeThemeId(defaults?.quick)
  const deepDefault = sanitizeThemeId(defaults?.deep)
  return `(function(){try{var p=new URLSearchParams(window.location.search);var m=p.get('mode')==='deep'?'deep':'quick';var d={quick:'${quickDefault}',deep:'${deepDefault}'};var t=d[m]||'legacy';var raw=localStorage.getItem('theme-storage');if(raw){var parsed=JSON.parse(raw);var map=parsed&&parsed.state&&parsed.state.themeByMode;var v=map&&map[m];if(v==='emerald'||v==='frozen'||v==='legacy')t=v;}var r=document.documentElement;r.dataset.mode=m;r.dataset.theme=t;var voids={legacy:'#080808',emerald:'#0B2E20',frozen:'#07240F'};r.style.setProperty('--bg-void',m==='deep'?'${DEEP_OBSIDIAN_VOID}':voids[t]);}catch(e){}})();`
}

export const PRE_HYDRATION_THEME_SCRIPT = buildPreHydrationThemeScript()
