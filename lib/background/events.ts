/**
 * Lightweight typed pub/sub event bus for cross-system ArcaneBackground reactions.
 * Decouples Hexcore commands, Terminal commands, navigation transitions, and
 * UI interactions from canvas render loop internals.
 */

export type ShockwaveKind =
  | 'ripple'
  | 'emp'
  | 'nav'
  | 'ignite'
  | 'pulse'
  | 'shatter'
  | 'lockdown'
  | 'overload'

export interface BackgroundOrigin {
  x: number
  y: number
}

export type BackgroundEvent =
  | {
      type: 'shockwave'
      x: number
      y: number
      kind: ShockwaveKind
      strength?: number
      maxRadius?: number
      ringCount?: number
    }
  | {
      type: 'ignite'
      active: boolean
      origin?: BackgroundOrigin
    }
  | {
      type: 'lockdown'
      active: boolean
      origin?: BackgroundOrigin
    }
  | {
      type: 'shatter'
      origin?: BackgroundOrigin
    }
  | {
      type: 'pulse'
      origin?: BackgroundOrigin
    }
  | {
      type: 'overload'
      origin?: BackgroundOrigin
    }

export type BackgroundEventListener = (event: BackgroundEvent) => void

const listeners = new Set<BackgroundEventListener>()

/**
 * Broadcasts a background event to all active listeners.
 * Safe no-op during SSR or when no canvas loop is mounted.
 */
export function emitBackgroundEvent(event: BackgroundEvent): void {
  if (listeners.size === 0) return
  listeners.forEach((listener) => {
    try {
      listener(event)
    } catch {
      // Never let a decorative subscriber break caller flows (e.g. navigation or CLI).
    }
  })
}

/**
 * Subscribes to background events. Returns an idempotent unsubscribe callback.
 */
export function subscribeBackgroundEvents(listener: BackgroundEventListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Clears all active listeners (primarily for isolated test cleanup).
 */
export function clearBackgroundEventListeners(): void {
  listeners.clear()
}
