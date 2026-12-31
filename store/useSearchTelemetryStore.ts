import { create } from "zustand"

interface SearchTelemetryState {
  lastSearchMs: number | null
  itemCount: number
  lastQuery: string | null
  lastMeasuredAt: string | null
  recordSearch: (ms: number, itemCount: number, query: string) => void
}

export const useSearchTelemetryStore = create<SearchTelemetryState>((set) => ({
  lastSearchMs: null,
  itemCount: 0,
  lastQuery: null,
  lastMeasuredAt: null,
  recordSearch: (lastSearchMs, itemCount, lastQuery) =>
    set({
      lastSearchMs: Math.max(0, Math.round(lastSearchMs * 100) / 100),
      itemCount,
      lastQuery,
      lastMeasuredAt: new Date().toISOString(),
    }),
}))
