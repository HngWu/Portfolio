/**
 * Returns a themed glyph character to represent a carousel position.
 *
 * Quick Pitch — indexed Elder Futhark runes: every slot gets its own
 * character so the set reads like a runic index. Active and inactive
 * slots differ only in CSS treatment (brightness/glow), not in character.
 *
 * Deep Dive — filled hex ⬢ for the active slot, hollow hex ⬡ for every
 * inactive slot. The filled/hollow contrast is the sole indicator.
 */
import { ELDER_FUTHARK } from "@/components/background/layers/runes"

export function getTabGlyph(index: number, isDeep: boolean, isActive?: boolean): string {
  if (isDeep) {
    return isActive ? '⬢' : '⬡'
  }
  const len = ELDER_FUTHARK.length
  return ELDER_FUTHARK[((index % len) + len) % len]
}
