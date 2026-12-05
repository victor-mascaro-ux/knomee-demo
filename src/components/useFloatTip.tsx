import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/* A tip that floats above its host, on <body>: for a host inside a box that
   clips (the table's rounded wrap, a folding card), so the bubble sits above
   it and never over what's under it. It goes when the page scrolls. Its look
   is .float-tip in index.css. */
export default function useFloatTip(text: ReactNode) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  useEffect(() => {
    if (!at) return
    const hide = () => setAt(null)
    window.addEventListener('scroll', hide, true)
    return () => window.removeEventListener('scroll', hide, true)
  }, [at])
  const show = (e: { currentTarget: Element }) => {
    const r = e.currentTarget.getBoundingClientRect()
    setAt({ x: r.left + r.width / 2, y: r.top })
  }
  const hide = () => setAt(null)
  return {
    host: { onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: hide },
    tip:
      at &&
      createPortal(
        <span className="float-tip" role="tooltip" style={{ left: at.x, top: at.y }}>
          {text}
        </span>,
        document.body,
      ),
  }
}
