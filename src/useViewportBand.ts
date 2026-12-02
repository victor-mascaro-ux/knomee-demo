import { useLayoutEffect, useState } from 'react'

// Modal positioning across embeddings.
//
// Default: let CSS `position: fixed; inset: 0` centre the modal in the visible
// window. That is correct for a standalone page, an internally-scrolling
// iframe, and the artifact preview — `fixed` pins to whatever the viewer sees,
// so the modal never drifts with scroll.
//
// The one exception is the GitHub Pages embed: the app runs in a full-height,
// same-origin iframe whose PARENT document scrolls. There `fixed` would centre
// on the tall iframe (off-screen), so we anchor an absolutely-positioned
// backdrop to the parent's visible band and follow the parent's scroll. We only
// do this when the parent is reachable (same-origin) AND our own window does
// not scroll — otherwise `fixed` is already right and we return nothing.
export function useViewportBand(active: boolean) {
  const [band, setBand] = useState<{ top: number; height: number } | null>(null)
  useLayoutEffect(() => {
    if (!active) return
    let parentWin: Window | null = null
    try {
      if (window.parent !== window && typeof window.parent.scrollY === 'number') parentWin = window.parent
    } catch {
      parentWin = null
    }
    const selfScrolls = document.documentElement.scrollHeight > window.innerHeight + 2
    // No reachable scrolling parent, or our own window scrolls → `fixed` is right.
    if (!parentWin || selfScrolls) {
      setBand(null)
      return
    }
    const place = () => setBand({ top: parentWin!.scrollY, height: parentWin!.innerHeight })
    place()
    parentWin.addEventListener('scroll', place, { passive: true })
    parentWin.addEventListener('resize', place)
    return () => {
      parentWin!.removeEventListener('scroll', place)
      parentWin!.removeEventListener('resize', place)
    }
  }, [active])
  return band ? ({ position: 'absolute', top: band.top, height: band.height } as const) : undefined
}
