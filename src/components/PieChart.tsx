/* The design system's pie (README, "Pie charts are one style"): the pie at
   168px with its legend beside it, each row its swatch (or the thing's own
   picture), its label, and its share at the right edge. Pointing at a slice
   or its row pops that slice out from the centre, with a drop shadow, over
   its neighbours, and lights the row. A picked slice (a filter) stays out
   and the rest dim. The Clients dashboard's confidence pie and My Prospects'
   Actionable Insights are both this; a new pie is too.

   A slice can carry a second answer as shades of its own colour (`parts`).
   At rest the slice is its own colour alone; only when it is out (pointed at,
   or picked) does it show its shades, a little apart from each other, and its
   legend row the split under its label (`sub`). Always on, the shades
   cluttered the pie. */

import { useState, type ReactNode } from 'react'

export interface PieSlice {
  label: string
  value: number
  color: string
  /** Drawn in the legend in place of the swatch (a mood's face, say). */
  icon?: ReactNode
  /** The slice split by a second answer, in shades of its colour, clockwise
      in this order, shown while the slice is out. Their values add up to the
      slice's. */
  parts?: { value: number; color: string }[]
  /** A second line in the slice's legend row, under its label (the parts'
      split, say), shown while the slice is out. */
  sub?: ReactNode
}

/* A 100 box: the pie's radius leaves room for the slice to pop out. */
const C = 50
const R = 46
const POP = 4
/* The gap between a slice's parts while it is out. */
const GAP = 2

/** A slice from angle a0 to a1, radians clockwise from twelve o'clock. */
function arc(a0: number, a1: number) {
  if (a1 - a0 >= Math.PI * 2 - 1e-6) {
    return `M ${C} ${C - R} A ${R} ${R} 0 1 1 ${C} ${C + R} A ${R} ${R} 0 1 1 ${C} ${C - R} Z`
  }
  const x = (a: number) => (C + R * Math.sin(a)).toFixed(2)
  const y = (a: number) => (C - R * Math.cos(a)).toFixed(2)
  const large = a1 - a0 > Math.PI ? 1 : 0
  return `M ${C} ${C} L ${x(a0)} ${y(a0)} A ${R} ${R} 0 ${large} 1 ${x(a1)} ${y(a1)} Z`
}

/** A part of a slice that is out, set a little apart from its neighbours: its
    two straight edges moved in by half the gap, so every gap is as wide however
    thin the part, and its outer edge kept on the circle. */
function apart(b0: number, b1: number) {
  const h = (b1 - b0) / 2
  const mid = b0 + h
  /* Where the moved-in edges meet, on the part's middle line. A part that is
     nearly the whole circle would put it far out; it stops a third of the
     way. */
  const t = Math.min(GAP / 2 / Math.sin(h), R / 3)
  const px = C + t * Math.sin(mid)
  const py = C - t * Math.cos(mid)
  const end = (b: number) => {
    const cos = Math.cos(b - mid)
    const run = -t * cos + Math.sqrt(R * R - t * t * (1 - cos * cos))
    return `${(px + run * Math.sin(b)).toFixed(2)} ${(py - run * Math.cos(b)).toFixed(2)}`
  }
  const large = b1 - b0 > Math.PI ? 1 : 0
  return `M ${px.toFixed(2)} ${py.toFixed(2)} L ${end(b0)} A ${R} ${R} 0 ${large} 1 ${end(b1)} Z`
}

export default function PieChart({
  slices,
  label,
  picked = null,
  onPick,
  counts = false,
  className,
}: {
  slices: PieSlice[]
  /** What the pie shows, said for screen readers. */
  label: string
  /** The slice a filter has picked: it stays out. */
  picked?: number | null
  /** Picking a slice or its row (a filter). Without it, pointing only shows. */
  onPick?: (i: number) => void
  /** The values are people: the row that is out shows its count beside its
      share, "36% (14)". */
  counts?: boolean
  className?: string
}) {
  const [hover, setHover] = useState<number | null>(null)
  const total = slices.reduce((a, s) => a + s.value, 0) || 1
  const out = hover ?? picked
  let acc = 0
  const geo = slices.map((s) => {
    const a0 = (acc / total) * Math.PI * 2
    acc += s.value
    const a1 = (acc / total) * Math.PI * 2
    const mid = (a0 + a1) / 2
    const whole = { d: arc(a0, a1), fill: s.color }
    /* Out, its shades share its angle by their values, apart; a slice with
       one part, or none, is out as itself. */
    const parts = s.parts?.filter((x) => x.value > 0) ?? []
    const sum = parts.reduce((a, x) => a + x.value, 0)
    let at = a0
    const out =
      parts.length > 1
        ? parts.map((x) => {
            const b0 = at
            at += ((a1 - a0) * x.value) / sum
            return { d: apart(b0, at), fill: x.color }
          })
        : [{ ...whole, fill: parts[0]?.color ?? s.color }]
    return { whole, out, dx: POP * Math.sin(mid), dy: -POP * Math.cos(mid) }
  })
  const pct = (v: number) => Math.round((v / total) * 100)
  const point = (i: number) => ({
    onMouseEnter: () => setHover(i),
    onMouseLeave: () => setHover((h) => (h === i ? null : h)),
    onClick: onPick ? () => onPick(i) : undefined,
  })
  const lifted = out !== null && slices[out] && slices[out].value > 0 ? out : null
  return (
    <div className={`pie-chart${onPick ? ' is-pickable' : ''}${className ? ` ${className}` : ''}`}>
      <svg className="pie" viewBox="0 0 100 100" role="img" aria-label={label}>
        {slices.map((s, i) =>
          s.value > 0 ? (
            <path
              key={s.label}
              className={`pie-slice${lifted === i ? ' is-under' : ''}${picked !== null && picked !== i ? ' dim' : ''}`}
              d={geo[i].whole.d}
              fill={geo[i].whole.fill}
              {...point(i)}
            />
          ) : null,
        )}
        {/* The slice that is out, drawn again last so it sits over its
            neighbours, its shadow on them. */}
        {lifted !== null && (
          <g
            key={`out-${lifted}`}
            className="pie-slice-out"
            style={{ transform: `translate(${geo[lifted].dx.toFixed(2)}px, ${geo[lifted].dy.toFixed(2)}px)` }}
            aria-hidden
          >
            {geo[lifted].out.map((x, j) => (
              <path key={j} d={x.d} fill={x.fill} />
            ))}
          </g>
        )}
      </svg>
      <ul className="pie-legend">
        {slices.map((s, i) => (
          <li
            key={s.label}
            className={`${out === i ? 'on' : ''}${picked === i ? ' is-sel' : ''}${s.sub ? ' has-sub' : ''}`}
            {...point(i)}
          >
            {s.icon ?? <span className="pie-swatch" style={{ background: s.color }} aria-hidden />}
            <span className="pie-label">{s.label}</span>
            <span className="pie-pct">
              {pct(s.value)}%{counts && <span className="pie-count"> ({s.value})</span>}
            </span>
            {s.sub && <span className="pie-sub">{s.sub}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
