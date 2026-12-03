import { useCallback, useLayoutEffect, useState } from 'react'

export type IndicatorBox = { left: number; top: number; width: number; height: number }

/**
 * Slides a highlight to the active item in a segmented control. Measures the
 * `[data-active="true"]` child inside the returned ref and reports its box, so
 * an absolutely-positioned highlight can transition to it. Re-measures when the
 * active key changes and whenever the container resizes or reflows (wrapping,
 * font swap). The container must be `position: relative` so offsets are
 * measured against it.
 *
 * The ref is a callback kept in state, so a container that is replaced (its
 * parent remounted under a new key, as Who you're reaching is when the tier
 * filter changes) is measured afresh. A ref object kept watching the old,
 * detached one, whose items measure 0 wide, and the highlight vanished.
 */
export function useSlideIndicator<T extends HTMLElement = HTMLDivElement>(activeKey: string) {
  const [nav, setNav] = useState<T | null>(null)
  const ref = useCallback((el: T | null) => setNav(el), [])
  const [box, setBox] = useState<IndicatorBox | null>(null)
  useLayoutEffect(() => {
    if (!nav) return
    const measure = () => {
      const el = nav.querySelector<HTMLElement>('[data-active="true"]')
      if (!el) return
      setBox({ left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(nav)
    // Fonts can swap after first paint and shift widths; re-measure shortly after.
    const t = window.setTimeout(measure, 80)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      window.clearTimeout(t)
    }
  }, [activeKey, nav])
  return { ref, box }
}
