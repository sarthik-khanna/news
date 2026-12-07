// shadcn/ui use-mobile (new-york-v4, https://ui.shadcn.com/docs/components/use-mobile). Used by the admin dashboard.
// Rewritten on useSyncExternalStore: the registry version set state inside an
// effect, which React's lint rules (rightly) reject.
import * as React from "react"

const MOBILE_BREAKPOINT = 768
const QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

function subscribe(onChange: () => void): () => void {
  const mql = window.matchMedia(QUERY)
  mql.addEventListener("change", onChange)
  return () => mql.removeEventListener("change", onChange)
}

const getSnapshot = () => window.matchMedia(QUERY).matches
// The server can't know the screen size; render the desktop layout first.
const getServerSnapshot = () => false

export function useIsMobile(): boolean {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
