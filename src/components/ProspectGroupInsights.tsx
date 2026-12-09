/* My Prospects' Actionable Insights: the prospects as a group. How the
   advisor's invitations are doing (a funnel, always the whole book, split by
   the link that brought them: shared or personal), who they are reaching
   (read from the prospects' own answers, narrowed by the tier bar above) and,
   beside it, how they compare with everyone on Knomee. One person's reading
   and next step is the table's job; names appear only when a funnel step is
   opened (who reached it, when, by which link). Under the funnel, one banner:
   the best next action, the biggest drop's, with the button that does it.
   Every figure comes from prospectGroup.ts.

   It arrives when it is opened, not when the page loads (the card starts
   folded): the CSS animates under `.collapse.open`, and the funnel's numbers
   count up once they come into view. Motion in groupInsights.css.

   My Clients and My Candidates keep the shared ActionableInsights card. */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useViewportBand } from '../useViewportBand'
import CollapsibleCard from './CollapsibleCard'
import PieChart from './PieChart'
import { BoltIcon, ChartIcon, ChevronDown, CloseIcon, FunnelIcon, KnomeeMark, PeopleIcon, PersonIcon, SendIcon, TargetIcon } from './icons'
import { BellIcon } from '../adoption/icons'
import { useSlideIndicator } from '../useSlideIndicator'
import useFloatTip from './useFloatTip'
import { prospects, type Prospect } from '../data/prospects'
import { confidenceSegments } from '../data/clients'
import { apiProducts } from '../data/apiStore'
import moodWorried from '../assets/moods/worried.svg'
import moodNeutral from '../assets/moods/neutral.svg'
import moodGreat from '../assets/moods/great.svg'
import {
  bookFunnel,
  groupProfile,
  invitationFunnel,
  LINK_LABEL,
  reachingVsKnomee,
  timeToConvert,
  TOPIC_TITLE,
  TTC_BASIS,
  type ConvertTime,
  type FunnelStep,
  type Level,
  type LinkKind,
  type StepKey,
  type SplitPart,
  type Thread,
  type Topic,
  type VsKnomee,
} from '../data/prospectGroup'

/* What each chart is for: the decision it settles. */
const WHY: Partial<Record<Topic, string>> = {
  posture: 'Where to start: the basics, their money as it is today, or a plan.',
  advisor: 'When to ask for the meeting: now, or after you’ve shown what you see.',
}
import './groupInsights.css'

/* A pencil, in the Nudge bell's line: the banner's buttons are one set. */
function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4 11.5-11.5Z" />
    </svg>
  )
}

/* ── The funnel ──────────────────────────────────────────────────────────────
   Four bars, centred, each as wide as its people, and between two bars the
   neck that narrows from one to the next: it reads as a funnel before a word
   of it is read. Each neck says what share went on and how many didn't, and
   the biggest drop's neck is the dark one. A bar is split by the link that
   brought its people (shared, personal), its step's name on it. A neck
   says the share that went on ("79% started"), its people on hover, a line
   each ("54/68 who clicked your link started the Adventures", "14/68 who
   clicked your link didn't start the Adventures"), and, by the numbers, a
   red arrow says the share that dropped ("21%", its tip the second line),
   the biggest one's tagged. A bar gives its people by
   link on hover ("51 shared links (75%)", "17 personal links (25%)").
   Clicking a
   step opens who reached it, when, and by which link; the shared link's
   people have no name before they complete (its login comes after the
   Adventures): at Clicked and Started they are a count under the list. */
const STEP_VERB: Record<StepKey, string> = {
  clicked: 'clicked',
  started: 'started',
  completed: 'completed',
  converted: 'became clients',
}
/* Who reached the step and not the next, tagged in its list. Completed and
   not converted is no drop: they are still prospects. */
const STOPPED: Partial<Record<StepKey, string>> = { clicked: 'Didn’t start', started: 'Didn’t finish' }
/* A neck's words: the share that went on. Its tip says the people, a line
   each (the user's words, 2026-12-04): "54/68 who clicked your link started
   the Adventures", "14/68 who clicked your link didn't start the
   Adventures". */
const NECK_WHO: Record<StepKey, string> = {
  clicked: 'who clicked your link',
  started: 'who started the Adventures',
  completed: 'who completed the Adventures',
  converted: 'who became clients',
}
/* What reaching a step means, and not reaching it, said of the step above's
   people. */
const NECK_WENT: Record<StepKey, string> = {
  clicked: 'clicked your link',
  started: 'started the Adventures',
  completed: 'completed them',
  converted: 'became clients',
}
const NECK_LEFT: Partial<Record<StepKey, string>> = {
  started: 'didn’t start the Adventures',
  completed: 'didn’t finish them',
}
function NeckRate({ children, tip }: { children: ReactNode; tip: string[] }) {
  const t = useFloatTip(
    <>
      {tip.map((l) => (
        <span className="gi-tip-line" key={l}>
          {l}
        </span>
      ))}
    </>,
  )
  return (
    <span className="gi-fun-rate" tabIndex={0} aria-label={tip.join('; ')} {...t.host}>
      <span>{children}</span>
      {t.tip}
    </span>
  )
}

/* A neck's drop, by the numbers: a red arrow and the share that didn't go
   on, the biggest one tagged beside it; its tip says the people. */
function NeckLoss({ pct, tip, leak }: { pct: number; tip: string; leak: boolean }) {
  const t = useFloatTip(tip)
  return (
    <span
      className="gi-fun-loss"
      tabIndex={0}
      aria-label={leak ? `Biggest drop: ${tip}` : tip}
      {...t.host}
    >
      {leak && <span className="gi-fun-drop">Biggest drop</span>}
      <span className="gi-fun-loss-n">
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden>
          <path d="M6 1.5v8.5M2.2 6.4 6 10.2l3.8-3.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {pct}%
      </span>
      {t.tip}
    </span>
  )
}

/* One step's bar: its parts by link, its step's name on it, centred (the
   user's call, 2026-12-04), and on hover its people by link, a line each:
   "51 shared links (75%)", "17 personal links (25%)". A name too long for
   one line on its bar takes two; a bar too narrow for its longest word has
   it beside, to its right, wrapping into the room there. A bar not split by
   link says its count. */
const measure = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null
function FunBar({ step, width }: { step: FunnelStep; width: string }) {
  const track = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLSpanElement>(null)
  const name = useRef<HTMLSpanElement>(null)
  /* Where the name goes: on the bar in a line, on it in two (inset from the
     track's ends to the bar's, less 6px), or beside it (from the track's
     left, with the room it has there). */
  type Place = { on: 'line' } | { on: 'wrap'; inset: number } | { on: 'beside'; left: number; room: number }
  const [place, setPlace] = useState<Place>({ on: 'line' })
  useLayoutEffect(() => {
    const t = track.current
    const b = bar.current
    const n = name.current
    if (!t || !b || !n) return
    const check = () => {
      const cs = getComputedStyle(n)
      const text = step.label
      const w = (x: string) => {
        if (!measure) return x.length * 7
        measure.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
        return measure.measureText(x).width
      }
      const tw = t.clientWidth
      const bw = b.offsetWidth
      const word = Math.max(...text.split(' ').map(w))
      /* On the bar, 6px clear of its ends: in a line if it fits, else in two
         if its longest word does; else beside it, in the room on its right
         (the bar is centred, so half of what it doesn't use). */
      let next: Place
      if (w(text) + 12 <= bw) next = { on: 'line' }
      else if (word + 12 <= bw) next = { on: 'wrap', inset: Math.round((tw - bw) / 2 + 6) }
      else {
        const left = Math.round((tw + bw) / 2 + 8)
        next = { on: 'beside', left, room: Math.max(0, tw - left) }
      }
      setPlace((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
    }
    check()
    /* Again once the web font is in: measured in the fallback, a name reads
       wider than it is. */
    let live = true
    document.fonts?.ready.then(() => live && check())
    const ro = new ResizeObserver(check)
    ro.observe(t)
    return () => {
      live = false
      ro.disconnect()
    }
  }, [width, step.label])
  const pct = (n: number) => Math.round((n / Math.max(1, step.count)) * 100)
  const lines = step.byLink
    ? (['shared', 'personal'] as LinkKind[]).map(
        (k) => `${step.byLink![k]} ${k} link${step.byLink![k] === 1 ? '' : 's'} (${pct(step.byLink![k])}%)`,
      )
    : [`${step.count} ${STEP_VERB[step.key]}`]
  const t = useFloatTip(
    <>
      {lines.map((l) => (
        <span className="gi-tip-line" key={l}>
          {l}
        </span>
      ))}
    </>,
  )
  return (
    <span className="gi-fun-track" ref={track} aria-hidden>
      <span className="gi-fun-bar" ref={bar} style={{ width }} {...t.host}>
        {step.byLink ? (
          <>
            <i className="is-shared" style={{ flexGrow: step.byLink.shared }} />
            <i className="is-personal" style={{ flexGrow: step.byLink.personal }} />
          </>
        ) : (
          <i className="is-shared" style={{ flexGrow: 1 }} />
        )}
      </span>
      <span
        className={`gi-fun-name${place.on === 'line' ? '' : ` is-${place.on}`}`}
        ref={name}
        style={
          place.on === 'beside'
            ? { left: place.left, maxWidth: place.room }
            : place.on === 'wrap'
              ? { left: place.inset, right: place.inset }
              : undefined
        }
      >
        {step.label}
      </span>
      {t.tip}
    </span>
  )
}

const DATE_HEAD: Record<StepKey, string> = {
  clicked: 'Clicked',
  started: 'Started',
  completed: 'Completed',
  converted: 'Converted',
}

function InviteFunnel({ steps, leakAt }: { steps: FunnelStep[]; leakAt: StepKey | null }) {
  const [open, setOpen] = useState<StepKey | null>(null)
  const top = Math.max(1, steps[0]?.count ?? 1)
  /* A bar's share of the first, never thinner than a sliver. */
  const width = (n: number) => `${Math.max(3, (n / top) * 100)}%`
  return (
    <div className="gi-fun" role="list">
      {steps.map((s, i) => {
        const prev = steps[i - 1]
        const next = steps[i + 1]
        const lost = prev && s.key !== 'converted' ? prev.count - s.count : 0
        /* "54/68 who clicked your link started the Adventures", and the
           drop's "14/68 who clicked your link didn't start the Adventures". */
        const wentLine = prev ? `${s.count}/${prev.count} ${NECK_WHO[prev.key]} ${NECK_WENT[s.key]}` : ''
        const leftLine = prev ? `${lost}/${prev.count} ${NECK_WHO[prev.key]} ${NECK_LEFT[s.key] ?? ''}` : ''
        const isLeak = leakAt === s.key
        const isOpen = open === s.key
        const id = `gi-fun-${s.key}`
        return (
          <div key={s.key} role="listitem" className={`gi-fun-step gi-fun-${i + 1}${isOpen ? ' is-open' : ''}`}>
            {prev && (
              <div className={`gi-fun-neck${isLeak ? ' is-leak' : ''}`}>
                <span
                  className="gi-fun-neck-shape"
                  style={{ '--from': width(prev.count), '--to': width(s.count) } as CSSProperties}
                  aria-hidden
                />
                <NeckRate tip={lost > 0 ? [wentLine, leftLine] : [wentLine]}>
                  <b>{s.rate}%</b> {STEP_VERB[s.key]}
                </NeckRate>
                {lost > 0 && (
                  <NeckLoss
                    leak={isLeak}
                    pct={Math.round((lost / Math.max(1, prev.count)) * 100)}
                    tip={leftLine}
                  />
                )}
              </div>
            )}
            <button
              type="button"
              className="gi-fun-row"
              aria-expanded={isOpen}
              aria-controls={id}
              aria-label={`${s.label}: ${s.count}${
                s.byLink ? `, ${s.byLink.shared} shared, ${s.byLink.personal} personal` : ''
              }`}
              onClick={() => setOpen(isOpen ? null : s.key)}
            >
              <FunBar step={s} width={width(s.count)} />
              <span className="gi-fun-num">
                <CountUp to={s.count} />
              </span>
              <span className="gi-fun-chev" aria-hidden>
                <ChevronDown />
              </span>
            </button>
            {isOpen && <StepPeople id={id} step={s} next={next} />}
          </div>
        )
      })}
    </div>
  )
}

/* Who reached a step: name, the link that brought them, the day; whoever
   stopped here is tagged. No filter by link (the user's call, 2026-12-04):
   the Link column says it, and the shared link's unnamed people are a count
   under the list. */
function StepPeople({ id, step, next }: { id: string; step: FunnelStep; next?: FunnelStep }) {
  const went = new Set((next?.people ?? []).map((x) => x.email))
  const tag = STOPPED[step.key]
  const list = step.people
  const unnamed = step.unnamed
  return (
    <div className="gi-fun-people" id={id}>
      {list.length > 0 && (
        <div
          className={`gi-fun-table${step.byLink ? '' : ' no-link'}`}
          role="table"
          aria-label={`Who ${STEP_VERB[step.key]}`}
        >
          <div className="gi-fun-tr is-head" role="row">
            <span role="columnheader">Name</span>
            {step.byLink && <span role="columnheader">Link</span>}
            <span role="columnheader">{DATE_HEAD[step.key]}</span>
          </div>
          <div className="gi-fun-tbody">
            {list.map((x) => (
              <div className="gi-fun-tr" role="row" key={x.email}>
                <span className="gi-fun-who" role="cell">
                  <span>{x.name}</span>
                  {tag && next && !went.has(x.email) && <span className="gi-fun-tag">{tag}</span>}
                </span>
                {step.byLink && (
                  <span role="cell">
                    <span className={`gi-link-chip is-${x.link}`}>
                      <span>{x.link === 'shared' ? 'Shared' : 'Personal'}</span>
                    </span>
                  </span>
                )}
                <span className="gi-fun-date" role="cell">
                  {x.on[step.key]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {unnamed > 0 && (
        <p className="gi-fun-unnamed">
          + {unnamed} through the shared link: no names until they complete the Adventures and log in.
        </p>
      )}
    </div>
  )
}

export function HelpTip({ text }: { text: string }) {
  return (
    <span className="help-tip tt help-tip-right" data-tip={text} tabIndex={0} role="img" aria-label={text}>
      ?
    </span>
  )
}

/* A number that counts up to itself each time the card opens onto it. It
   counts when it comes into view, and goes back to 0 only when the card is
   folded away, so scrolling past it does not replay it. */
function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [n, setN] = useState(to)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const folded = () => !el.closest('.collapse.open')
    let raf = 0
    let counted = false
    if (folded()) setN(0)
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !counted) {
        counted = true
        const start = performance.now()
        const tick = (t: number) => {
          const k = Math.min(1, (t - start) / 900)
          setN(Math.round(to * (1 - Math.pow(1 - k, 3))))
          if (k < 1) raf = requestAnimationFrame(tick)
        }
        cancelAnimationFrame(raf)
        raf = requestAnimationFrame(tick)
      } else if (!e.isIntersecting && folded()) {
        counted = false
        cancelAnimationFrame(raf)
        setN(0)
      }
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to])
  return <span ref={ref}>{n}</span>
}

/* Both answers run from bad to good, so they wear the Client Confidence
   pie's mood ramp: its colour and its face, worst (Frustrated) to best
   (Delighted). Three levels take the ends and the middle. */
const MOOD: Record<NonNullable<SplitPart['mood']>, { color: string; art: string }> = {
  1: { color: confidenceSegments[0].color, art: moodWorried },
  3: { color: confidenceSegments[2].color, art: moodNeutral },
  5: { color: confidenceSegments[4].color, art: moodGreat },
}

/* The one pie: one answer makes the slices, in its moods; the other splits a
   slice into shades of its colour, its full colour for the best answer and
   paler for the worse ones, shown when the slice is pointed at. The toggle
   swaps which answer leads. */
type Lead = 'posture' | 'advisor'
const LEVELS: Level[] = [1, 3, 5]
/* Each label says its question, so a slice reads on its own: "Uneasy" alone
   left the reader asking "uneasy about what?". */
const LEVEL_LABEL: Record<Lead, Record<Level, string>> = {
  posture: { 1: 'Uneasy with money', 3: 'Building confidence', 5: 'Confident with money' },
  advisor: { 1: 'Doubt an advisor would help', 3: 'Unsure an advisor would help', 5: 'Think an advisor would help' },
}
/* The slice's split, under its label: the other question, asked once, then
   its answers in a word ("Advisor would help? 1 yes · 3 unsure · 10 no"). */
const SPLIT_QUESTION: Record<Lead, string> = { posture: 'Confidence with money:', advisor: 'Advisor would help?' }
const SPLIT_WORD: Record<Lead, Record<Level, string>> = {
  posture: { 1: 'uneasy', 3: 'building', 5: 'confident' },
  advisor: { 1: 'no', 3: 'unsure', 5: 'yes' },
}
/* Each mood's shades, by the other answer (best, middle, worst): even steps
   toward white, 0.055 apart in OKLab, so red, yellow and green step alike. A
   share of white made red's steps twice yellow's. From the mood colours
   above (confidenceSegments). */
const SHADES: Record<Level, Record<Level, string>> = {
  1: { 5: '#ff9080', 3: '#ffa89a', 1: '#ffbfb4' },
  3: { 5: '#fff040', 3: '#fff58a', 1: '#fffabd' },
  5: { 5: '#a0f040', 3: '#b6f479', 1: '#cbf8a3' },
}

/* A card's best next action, its foot: what to do, how Knomee helps with it
   and where to find that, and the button that opens it (the user's call,
   2026-12-08: every insight ends on one). The mark and the words are one
   group, the mark on the first line; the group and the button are centred on
   each other. My Clients' card uses it too (ClientGroupInsights), in its own
   accent: --gi-accent. */
export function BestAction({ headline, children, control }: { headline?: ReactNode; children: ReactNode; control?: ReactNode }) {
  return (
    <p className={`gi-callout gi-best${control ? ' has-action' : ''}`}>
      <span className="gi-callout-msg">
        <KnomeeMark size={18} color="var(--gi-accent, var(--k-grape))" />
        <span>
          <span className="gi-best-tag">Best next action</span>
          {headline && (
            <>
              <b>{headline}</b>{' '}
            </>
          )}
          {children}
        </span>
      </span>
      {control && <span className="gi-callout-act">{control}</span>}
    </p>
  )
}

/* Where Knomee helps with what the pie's leading answer asks for: the API
   Store product that puts it on each one's record in the advisor's CRM
   (Knomee feeds the CRM, never stands in for it). */
const LEAD_HELP: Record<Lead, { product: string; does: string; icon: ReactNode }> = {
  posture: {
    product: 'goals',
    does: 'puts each one’s goals and readiness in your CRM, so you know where to start.',
    icon: <TargetIcon />,
  },
  advisor: {
    product: 'profile',
    does: 'puts each one’s Financial ID in your CRM, so the finding to send is a click away.',
    icon: <PersonIcon />,
  },
}

/* Time to convert, month by month: days from sending the link to becoming a
   client, the advisor's beside everyone's on Knomee. One axis (days, from
   0), a 2px line each, the last value at each line's end; pointing at a month
   shows a crosshair and one tip for both lines. The plot takes what the card
   leaves it, so the card stays as tall as the pie's beside it. */
function TimeToConvert({ data }: { data: ConvertTime }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const [at, setAt] = useState<number | null>(null)
  const tip = useFloatTip(
    at === null ? null : (
      <>
        <span className="gi-tip-line gi-tip-head">{data.months[at].full}</span>
        <span className="gi-tip-line">
          <i className="gi-tip-key is-you" aria-hidden />
          {data.you[at]} days · You
        </span>
        <span className="gi-tip-line">
          <i className="gi-tip-key is-all" aria-hidden />
          {data.knomee[at]} days · Knomee
        </span>
      </>
    ),
  )
  const { w, h } = size
  const n = data.months.length
  const last = n - 1
  const padL = 26
  const padR = 30
  const padT = 8
  const padB = 24
  const max = Math.ceil(Math.max(...data.you, ...data.knomee) / 25) * 25
  const ticks = [0, max / 2, max]
  const step = (w - padL - padR) / (n - 1)
  const x = (i: number) => padL + i * step
  const y = (v: number) => padT + (1 - v / max) * (h - padT - padB)
  const path = (vs: number[]) => vs.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  /* The end labels, at least 13px apart. */
  let endYou = y(data.you[last])
  let endAll = y(data.knomee[last])
  if (Math.abs(endYou - endAll) < 13) {
    const mid = (endYou + endAll) / 2
    const up = endYou <= endAll ? -1 : 1
    endYou = mid + up * 6.5
    endAll = mid - up * 6.5
  }
  const series = [
    { k: 'all', vs: data.knomee },
    { k: 'you', vs: data.you },
  ]
  const label = `Time to convert prospects, in days, ${data.months[0].full} to ${data.months[last].full}: yours went from ${data.you[0]} to ${data.you[last]}, everyone on Knomee’s from ${data.knomee[0]} to ${data.knomee[last]}.`
  return (
    <div className="gi-ttc" ref={box}>
      {w > 0 && h > 0 && (
        <svg width={w} height={h} role="img" aria-label={label} onMouseLeave={() => setAt(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line className={`gi-ttc-grid${t === 0 ? ' is-base' : ''}`} x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} />
              <text className="gi-ttc-tick" x={padL - 8} y={y(t) + 3.5} textAnchor="end">
                {t}
              </text>
            </g>
          ))}
          {data.months.map((m, i) => (
            <text key={m.full} className={`gi-ttc-tick${at === i ? ' is-on' : ''}`} x={x(i)} y={h - 6} textAnchor="middle">
              {m.short}
            </text>
          ))}
          {at !== null && <line className="gi-ttc-cross" x1={x(at)} x2={x(at)} y1={padT} y2={h - padB} />}
          {series.map(({ k, vs }) => (
            <path key={k} className={`gi-ttc-line is-${k}`} d={path(vs)} pathLength={1} />
          ))}
          {series.map(({ k, vs }) =>
            (at === null || at === last ? [last] : [at, last]).map((i) => (
              <circle key={`${k}${i}`} className={`gi-ttc-dot is-${k}`} cx={x(i)} cy={y(vs[i])} r={4} />
            )),
          )}
          <text className="gi-ttc-end is-you" x={x(last) + 9} y={endYou + 4}>
            {data.you[last]}
          </text>
          <text className="gi-ttc-end is-all" x={x(last) + 9} y={endAll + 4}>
            {data.knomee[last]}
          </text>
          {/* A column per month, the whole plot's height, wider than the
              points: the hover's targets. */}
          {data.months.map((m, i) => (
            <rect
              key={m.full}
              className="gi-ttc-hit"
              x={x(i) - step / 2}
              y={padT}
              width={step}
              height={h - padT - padB}
              onMouseEnter={(e) => {
                setAt(i)
                tip.host.onMouseEnter(e)
              }}
              onMouseLeave={tip.host.onMouseLeave}
            />
          ))}
        </svg>
      )}
      {tip.tip}
    </div>
  )
}

/* The pie's two answers, the advisor's people over everyone on Knomee, each
   an average of 5, then what to do about the widest gap. The adoption demo's
   (the standing book shows Time to convert in its place). */
function VsBars({ vs }: { vs: VsKnomee }) {
  return (
    <div className="gi-thread gi-vs">
      <div className="gi-vs-bars">
      {vs.rows.map((r) => (
        <div className="gi-cmp-row" key={r.label}>
          <span className="gi-cmp-label">{r.label}</span>
          <span className="gi-cmp-bar is-you">
            <i style={{ width: `${Math.max(r.you * 100, 1)}%` }} />
            <b>{r.youText}</b>
          </span>
          <span className="gi-cmp-bar is-all">
            <i style={{ width: `${Math.max(r.all * 100, 1)}%` }} />
            <span>{r.allText}</span>
          </span>
        </div>
      ))}
      </div>
      <BestAction>{vs.action}</BestAction>
    </div>
  )
}

/* How this chart works, opened by the (?) beside Who you're reaching: what
   each of its two answers settles, and how to see it for one tier. A DS modal (README): plum header, white body, one
   full-width pill to close, portalled to <body> and placed by
   useViewportBand. */
function RulesModal({ threads, onClose }: { threads: Thread[]; onClose: () => void }) {
  const bandStyle = useViewportBand(true)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const html = document.documentElement
    const body = document.body
    const prev = [html.style.overflow, body.style.overflow]
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      html.style.overflow = prev[0]
      body.style.overflow = prev[1]
    }
  }, [onClose])
  return createPortal(
    <div className="modal-backdrop" style={bandStyle} onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="gi-rules-title">
      <div className="modal explain-modal gi-rules-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title" id="gi-rules-title">
            How This Chart Works
          </h2>
          <button className="modal-close" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body explain-body gi-rules-body">
          <section className="ex-sec">
            <h3 className="ex-h">Why these two answers</h3>
            <ul className="gi-why">
              {threads.map((t) => (
                <li key={t.key}>
                  <b>{TOPIC_TITLE[t.topic]}</b>
                  <span>{WHY[t.topic] ?? `${t.headline}.`}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="ex-sec">
            <h3 className="ex-h">For one tier</h3>
            <p className="ex-text">
              Click Ready Now, Considering or Nurture in Top Line Metrics, and the chart shows only that tier’s
              prospects.
            </p>
          </section>
        </div>
        <div className="modal-footer">
          <button className="btn btn-primary" type="button" onClick={onClose}>
            Got It
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default function ProspectGroupInsights({
  focus,
  convertedNow = 0,
  rows,
  leakAction,
  onRewriteInvite,
  nudge,
  convertedEmails,
  readyNow,
}: {
  /** The tier the bar above is focused on: its people, its label. */
  focus: { tierId: 'tier1' | 'tier2' | 'tier3'; label: string } | null
  /** Prospects converted to clients this session, on top of the book's own. */
  convertedNow?: number
  /** Who they are, so the funnel's Converted lists them. */
  convertedEmails?: ReadonlySet<string>
  /** Another book (the adoption demo's, which changes step by step): its
      funnel and its readings from its own rows. The standing book's when
      not passed. */
  rows?: Prospect[]
  /** A control at the end of the leak's banner (the adoption demo's Nudge). */
  leakAction?: ReactNode
  /** Opens a warmer invite to share, when the leak is people who opened the
      link and never started (the standing book's Rewrite Invite). */
  onRewriteInvite?: () => void
  /** Someone who stopped halfway: the best next action, with its Nudge,
      when the biggest drop is people stopping part-way. */
  nudge?: { name: string; sent: boolean; onNudge: () => void }
  /** The Ready Now prospects (Tier 1): how many, whether the page shows only
      them, and the toggle. Time to convert's best next action. */
  readyNow?: { count: number; on: boolean; onToggle: () => void }
}) {
  const book = rows ?? prospects
  const { steps, leak } = useMemo(
    () => (rows ? bookFunnel(rows) : invitationFunnel(convertedNow, convertedEmails)),
    [rows, convertedNow, convertedEmails],
  )
  /* What each link brought in the end: the legend's reading. */
  const first = steps[0]?.byLink
  const won = steps.find((x) => x.key === 'converted')?.byLink
  const tierId = focus?.tierId
  const scope = useMemo(() => (tierId ? book.filter((p) => p.tier === tierId) : book), [book, tierId])
  const group = useMemo(() => groupProfile(scope, tierId ? 'tier' : 'book'), [scope, tierId])
  /* The pie's people beside everyone on Knomee (none under five people). */
  const vs = useMemo(() => reachingVsKnomee(scope, tierId ? 'tier' : 'book'), [scope, tierId])
  const [rulesOpen, setRulesOpen] = useState(false)
  const [lead, setLead] = useState<Lead>('posture')
  const leadInd = useSlideIndicator(lead)
  const other: Lead = lead === 'posture' ? 'advisor' : 'posture'
  const cell = (main: Level, sub: Level) =>
    lead === 'posture' ? group.cross.cells[main][sub] : group.cross.cells[sub][main]
  const leadThread = group.threads.find((t) => t.topic === lead)
  /* The one best next action, the biggest drop's (the user's call,
     2026-12-04): people who opened the link and never started get a warmer
     invite; people who stopped part-way, a nudge to the one who stopped
     halfway. The adoption demo passes its own control. */
  const best: { headline: string; action: string; control: ReactNode } | null = (() => {
    if (!leak) return null
    if (leakAction != null) return { headline: leak.headline, action: leak.action, control: leakAction }
    if (leak.at === 'started' && onRewriteInvite)
      return {
        headline: leak.headline,
        action: 'Knomee wrote you a warmer invite: it promises their own Financial ID and says it takes a few minutes.',
        control: (
          <button className="gi-nudge-btn" type="button" onClick={onRewriteInvite}>
            <PencilIcon />
            Rewrite Invite
          </button>
        ),
      }
    if (leak.at === 'completed' && nudge) {
      const firstName = nudge.name.split(' ')[0]
      return nudge.sent
        ? { headline: leak.headline, action: `${nudge.name} nudged today: you’ll see when ${firstName} finishes.`, control: null }
        : {
            headline: leak.headline,
            action: `Start with ${nudge.name}, who stopped halfway: Nudge resends ${firstName}’s link, and it opens right where ${firstName} stopped.`,
            control: (
              <button className="gi-nudge-btn" type="button" onClick={nudge.onNudge}>
                <BellIcon />
                Nudge
              </button>
            ),
          }
    }
    return { headline: leak.headline, action: leak.action, control: null }
  })()
  /* The pie's best next action: what its leading answer asks for, and the
     Knomee product that helps, opened in the API Store (the standing book
     only: the adoption demo stays on its page). */
  const help = LEAD_HELP[lead]
  const product = apiProducts.find((x) => x.id === help.product)
  /* Time to convert: the standing book's, in the place of the bars. */
  const ttc = useMemo(() => (rows ? null : timeToConvert()), [rows])
  const ttcYou = ttc?.you[ttc.you.length - 1]
  const ttcAll = ttc?.knomee[ttc.knomee.length - 1]

  return (
    <CollapsibleCard
      className="insights-card gi-card"
      icon={<BoltIcon color="#7639a1" />}
      title="Actionable Insights"
      hint={<HelpTip text="Your prospects as a group. Each person is in the table below." />}
      bodyClassName="cmd-body gi-body"
      /* Folded unless the best next action has a button: then it opens on
         it. */
      defaultOpen={best?.control != null}
    >
      {/* 1 · The funnel. It always counts everyone: a tier only exists once
          someone completes, so the bar above cannot narrow it. Headed like
          the sections under it: icon, title, and on the right the two links'
          key, each with what share of its clicks became clients. */}
      <section className={`gi-sec${focus ? ' is-lensed' : ''}`}>
        <div className="gi-head">
          <h3 className="gi-title has-icon">
            <SendIcon color="var(--k-grape)" />
            <span>How your invitations are doing</span>
          </h3>
          {first && won ? (
            <span className="gi-link-legend">
              {(['shared', 'personal'] as LinkKind[]).map((k) => (
                <span key={k}>
                  <i className={`is-${k}`} aria-hidden />
                  <b>{LINK_LABEL[k]}</b>
                  <span>
                    {first[k] ? Math.round((won[k] / first[k]) * 100) : 0}% became clients
                  </span>
                </span>
              ))}
            </span>
          ) : (
            <span className="gi-sub">All time</span>
          )}
        </div>
        {/* The funnel in a card like the sections' below (the user's call,
            2026-12-04), its best next action the card's foot, as their
            insight lines are. */}
        <div className="gi-thread gi-fun-card">
          <InviteFunnel steps={steps} leakAt={leak?.at ?? null} />
          {/* The best next action: one banner, the biggest drop's, its button
              at its end. */}
          {best && (
            <BestAction headline={best.headline} control={best.control}>
              {best.action}
            </BestAction>
          )}
        </div>
        {focus && <p className="gi-note">Not filtered by tier.</p>}
      </section>

      {/* 2 and 3, side by side while the card is wide enough: who they are,
          and how that compares with everyone on Knomee. Each its own section;
          narrower, the comparison goes under. */}
      {(group.threads.length > 0 || vs || ttc) && (
      <div className="gi-pair-box">
      <div className={`gi-pair${group.threads.length > 0 && (vs || ttc) ? ' is-two' : ''}`}>
      {/* 2 · Who they are, from their own answers. Keyed by tier, so the
          cards arrive again when the tier bar changes them. A book too small
          for any reading has no section. */}
      {group.threads.length > 0 && (
      <section className="gi-sec">
        <div className="gi-head">
          <h3 className="gi-title has-icon">
            <PeopleIcon color="var(--k-grape)" />
            <span>
              Who you’re reaching
              {focus && (
                <>
                  {' '}in <span className="gi-title-tier">{focus.label}</span>
                </>
              )}
            </span>
            <button
              type="button"
              className="help-tip gi-help-btn"
              aria-label="How this chart works"
              onClick={() => setRulesOpen(true)}
            >
              ?
            </button>
          </h3>
          <span className="gi-sub">
            {group.size} {group.size === 1 ? 'prospect' : 'prospects'}
          </span>
        </div>
        <div className="gi-threads is-one" key={tierId ?? 'all'}>
          {group.cross.n > 0 && (
            <div className="gi-thread gi-mix">
              {/* Which answer makes the slices; the other shades them. The
                  invite modal's segmented toggle. */}
              <div className="invite-tabs slide-nav gi-mix-toggle" role="tablist" ref={leadInd.ref}>
                {leadInd.box && (
                  <span
                    className="slide-ind slide-ind-round"
                    style={{
                      transform: `translate(${leadInd.box.left}px, ${leadInd.box.top}px)`,
                      width: leadInd.box.width,
                      height: leadInd.box.height,
                    }}
                  />
                )}
                {(['posture', 'advisor'] as Lead[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={lead === k}
                    data-active={lead === k}
                    className={`invite-tab${lead === k ? ' is-on' : ''}`}
                    onClick={() => setLead(k)}
                  >
                    {TOPIC_TITLE[k]}
                  </button>
                ))}
              </div>
              <PieChart
                key={lead}
                counts
                label={`${TOPIC_TITLE[lead]}, each part shaded by ${TOPIC_TITLE[other].toLowerCase()}`}
                slices={LEVELS.map((main) => {
                  const subs = [5, 3, 1] as Level[]
                  const parts = subs.map((sub) => ({
                    sub,
                    value: cell(main, sub),
                    color: SHADES[main][sub],
                  }))
                  return {
                    label: LEVEL_LABEL[lead][main],
                    value: parts.reduce((a, x) => a + x.value, 0),
                    color: MOOD[main].color,
                    icon: <img className="pie-face" src={MOOD[main].art} alt="" />,
                    parts,
                    sub: (
                      <>
                        <span className="pie-sub-q">{SPLIT_QUESTION[other]}</span>
                        {parts
                          .filter((x) => x.value > 0)
                          .map((x) => (
                            <span key={x.sub}>
                              <i className="pie-swatch" style={{ background: x.color }} aria-hidden />
                              {x.value} {SPLIT_WORD[other][x.sub]}
                            </span>
                          ))}
                      </>
                    ),
                  }
                })}
              />
              {/* The best next action: what to do about the answer that leads,
                  and the Knomee product that helps, a click away. */}
              {leadThread && (
                <BestAction
                  headline={`${leadThread.headline}.`}
                  control={
                    !rows &&
                    product && (
                      <button
                        className="gi-nudge-btn"
                        type="button"
                        onClick={() => {
                          window.location.hash = `#/api-store/${product.id}`
                        }}
                      >
                        {help.icon}
                        Open {product.name}
                      </button>
                    )
                  }
                >
                  {leadThread.action}{' '}
                  {product &&
                    `${product.name}, ${product.subscribed ? 'which you already have' : 'in the API Store'}, ${help.does}`}
                </BestAction>
              )}
            </div>
          )}
        </div>
      </section>
      )}

      {/* 3 · Time to convert, the advisor's beside everyone's on Knomee (the
          user's call, 2026-12-08), from sending the link to becoming a client.
          The adoption demo keeps the two answers' bars. */}
      {ttc && ttcYou != null && ttcAll != null && (
        <section className="gi-sec">
          <div className="gi-head">
            <h3 className="gi-title has-icon">
              <ChartIcon color="var(--k-grape)" />
              <span>You vs. everyone on Knomee</span>
              <HelpTip text={TTC_BASIS} />
            </h3>
            <span className="gi-legend is-lines" aria-hidden>
              <span className="gi-key">
                <i className="is-you" />
                You
              </span>
              <span className="gi-key">
                <i className="is-all" />
                Knomee
              </span>
            </span>
          </div>
          <div className="gi-thread gi-ttc-card">
            <p className="gi-ttc-title">
              Time to convert prospects
              <span>Days from sending the link to becoming a client</span>
            </p>
            <TimeToConvert data={ttc} />
            <BestAction
              headline={`Yours take ${ttcYou} days to become clients; on Knomee, ${ttcAll}.`}
              control={
                readyNow &&
                readyNow.count > 0 && (
                  <button className="gi-nudge-btn" type="button" aria-pressed={readyNow.on} onClick={readyNow.onToggle}>
                    <FunnelIcon />
                    {readyNow.on ? 'Show Everyone' : 'Show Ready Now'}
                  </button>
                )
              }
            >
              {readyNow && readyNow.count > 0
                ? `Meet your ${readyNow.count} Ready Now first: Knomee’s KQ picks out who’s ready from their answers.`
                : 'Meet the Ready Now first: Knomee’s KQ picks out who’s ready from their answers.'}
            </BestAction>
          </div>
        </section>
      )}
      {!ttc && vs && (
        <section className="gi-sec">
          <div className="gi-head">
            <h3 className="gi-title has-icon">
              <ChartIcon color="var(--k-grape)" />
              <span>You vs. everyone on Knomee</span>
              <HelpTip text={vs.basis} />
            </h3>
            <span className="gi-legend" aria-hidden>
              <span className="gi-key">
                <i className="is-you" />
                You
              </span>
              <span className="gi-key">
                <i className="is-all" />
                Knomee
              </span>
            </span>
          </div>
          <VsBars vs={vs} key={tierId ?? 'all'} />
        </section>
      )}
      </div>
      </div>
      )}

      {rulesOpen && <RulesModal threads={group.threads} onClose={() => setRulesOpen(false)} />}
    </CollapsibleCard>
  )
}
