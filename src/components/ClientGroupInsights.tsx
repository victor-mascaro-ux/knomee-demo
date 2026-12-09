/* My Clients' Actionable Insights: the clients as a group, the client side's
   answer to My Prospects' card (ProspectGroupInsights). Where that card reads
   a funnel, a pie and Time to convert, a book of clients asks other things:

   1 · How your relationships are moving: each client's tier 90 days ago
       beside today's, as a flow. The slips are the dark bands; the biggest is
       the best next action, a check-in Knomee sends.
   2 · What's changing in their lives: the life events the clients logged,
       by kind, each split by whether the advisor has reached out. The kind
       most left unanswered is the best next action: one play for all of them.
   3 · You vs. everyone on Knomee: each KR dimension's average beside
       Knomee's. The widest gap is the best next action.

   One person's reading and next step is the table's job; names appear only
   when a band or a row is opened. The tier bar in Top Line Metrics narrows
   2 and 3 to its tier and, in 1, lights the bands into and out of it. Every
   figure comes from clientGroup.ts. Folded until opened, like the prospects'
   card; its motion is groupInsights.css's, in the client side's teal. */

import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import CollapsibleCard from './CollapsibleCard'
import useFloatTip from './useFloatTip'
import { BestAction, HelpTip } from './ProspectGroupInsights'
import { BoltIcon, ChartIcon, PersonIcon, TargetIcon } from './icons'
import { BellIcon } from '../adoption/icons'
import { lifeEventArt } from '../screens/profileParts'
import { apiProducts } from '../data/apiStore'
import type { Client, ClientTier } from '../data/clients'
import {
  DIM_ACTION,
  DIM_HELP,
  DIM_LABEL,
  DIM_QUESTION,
  DIMS_BASIS,
  EVENT_NOUN,
  EVENT_PLAY,
  krDrivers,
  lifeEvents,
  NO_GAP_ACTION,
  SCORED,
  THEN_ORDER,
  TIER_NAME,
  tierMoves,
  type DimKey,
  type EventCount,
  type Flow,
  type ScoredTier,
  type Then,
} from '../data/clientGroup'
import { toast } from '../toast'
import './groupInsights.css'

/* ── Icons, drawn like icons.tsx's: the 18 grid, solid where they can be. ── */
function FlowIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path d="M2 4.5h4.2c3.6 0 2.4 9 6 9H16" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M2 13.5h4.2c1.6 0 2.2-1.8 2.8-4.5M16 4.5h-3.8c-.9 0-1.5.6-2 1.6" stroke={color} strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
      <path d="m13.6 11.2 2.4 2.3-2.4 2.3" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function CalendarIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <rect x="2" y="3.5" width="14" height="12.5" rx="2.2" stroke={color} strokeWidth="1.6" />
      <path d="M2 7.5h14" stroke={color} strokeWidth="1.6" />
      <path d="M5.8 2v3M12.2 2v3" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9 13.8s-2.8-1.6-2.8-3.3a1.4 1.4 0 0 1 2.8-.4 1.4 1.4 0 0 1 2.8.4c0 1.7-2.8 3.3-2.8 3.3Z" fill={color} />
    </svg>
  )
}
const ACCENT = 'var(--client-ink)'

/* ── 1 · How your relationships are moving ───────────────────────────────────
   Two columns of tiers, 90 days ago and today, each as tall as its clients,
   and between them a band per move, as thick as the clients who made it:
   held (pale, its tier's tint), moved up (green), slipped (red, the biggest
   darker and tagged), new (grape: they were prospects, the funnel's own
   colour). A band says its move on hover and lists who made it on click. */
const THEN_LABEL: Record<Then, string> = { new: 'New clients', ...TIER_NAME }
const flowKey = (f: Flow) => `${f.from}>${f.to}`
function flowLine(f: Flow) {
  const n = f.people.length
  const who = `${n} client${n === 1 ? '' : 's'}`
  switch (f.dir) {
    case 'new':
      return `${who} new from your prospects, now ${TIER_NAME[f.to]}`
    case 'held':
      return `${who} stayed ${TIER_NAME[f.to]}`
    case 'up':
      return `${who} moved up from ${TIER_NAME[f.from as ScoredTier]} to ${TIER_NAME[f.to]}`
    default:
      return `${who} slipped from ${TIER_NAME[f.from as ScoredTier]} to ${TIER_NAME[f.to]}`
  }
}

function TierFlow({
  flows,
  then,
  now,
  slip,
  focus,
  open,
  onOpen,
}: {
  flows: Flow[]
  then: Record<Then, number>
  now: Record<ScoredTier, number>
  slip: Flow | null
  focus: ScoredTier | null
  open: string | null
  onOpen: (key: string | null) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const read = () => setW(el.clientWidth)
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const [at, setAt] = useState<Flow | null>(null)
  const tip = useFloatTip(at ? flowLine(at) : null)

  const H = 232
  const nodeW = 10
  const gap = 12
  const labelW = w < 520 ? 104 : 150
  const left = THEN_ORDER.filter((k) => then[k] > 0)
  const right = SCORED.filter((k) => now[k] > 0)
  const total = Math.max(1, right.reduce((a, k) => a + now[k], 0))
  const scale = (H - gap * (Math.max(left.length, right.length) - 1)) / total
  /* Each column's nodes, top to bottom, the column centred in the height. */
  const column = <K extends string>(keys: K[], count: (k: K) => number) => {
    const height = keys.reduce((a, k) => a + count(k) * scale, 0) + gap * (keys.length - 1)
    let y = (H - height) / 2
    const out = {} as Record<K, { y: number; h: number }>
    for (const k of keys) {
      const h = count(k) * scale
      out[k] = { y, h }
      y += h + gap
    }
    return out
  }
  const L = column(left, (k) => then[k])
  const R = column(right, (k) => now[k])
  const x0 = labelW + nodeW
  const x1 = Math.max(x0 + 40, w - labelW - nodeW)
  const xm = (x0 + x1) / 2
  /* Bands leave a node in the order of where they go, and arrive in the order
     of where they came from, so none cross more than they must. */
  const outAt: Record<string, number> = {}
  const inAt: Record<string, number> = {}
  const bands = flows.map((f) => {
    const h = f.people.length * scale
    const sy = L[f.from].y + (outAt[f.from] ?? 0)
    const ty = R[f.to].y + (inAt[f.to] ?? 0)
    outAt[f.from] = (outAt[f.from] ?? 0) + h
    inAt[f.to] = (inAt[f.to] ?? 0) + h
    const d = `M${x0},${sy} C${xm},${sy} ${xm},${ty} ${x1},${ty} L${x1},${ty + h} C${xm},${ty + h} ${xm},${sy + h} ${x0},${sy + h} Z`
    return { f, d, mid: (sy + ty + h) / 2 }
  })
  const slipBand = slip ? bands.find((b) => flowKey(b.f) === flowKey(slip)) : undefined
  const lit = (f: Flow) => !focus || f.to === focus || f.from === focus
  const onKey = (e: KeyboardEvent, key: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onOpen(open === key ? null : key)
    }
  }
  const delta = (k: ScoredTier) => now[k] - (then[k] ?? 0)
  /* More Engaged is good and more Reconnect bad; Attention's change says
     nothing on its own (fewer can mean they slipped on), so it stays plain. */
  const deltaTone = (k: ScoredTier, d: number) =>
    k === 'attention' ? '' : (k === 'engaged') === d > 0 ? 'is-good' : 'is-bad'
  const label = `Clients by tier, 90 days ago and today. ${flows.map(flowLine).join('. ')}.`

  return (
    <div className="gi-flow-wrap">
      <div className="gi-flow-cols" aria-hidden>
        <span>90 days ago</span>
        <span>Today</span>
      </div>
      <div className="gi-flow" ref={box}>
        {w > 0 && (
          <svg width={w} height={H} role="img" aria-label={label}>
            <g className="gi-flow-bands">
              {bands.map(({ f, d }) => {
                const key = flowKey(f)
                const isSlip = slip != null && flowKey(slip) === key
                return (
                  <path
                    key={key}
                    d={d}
                    className={`gi-band is-${f.dir}${f.dir === 'held' ? ` is-${f.to}` : ''}${isSlip ? ' is-slip' : ''}${
                      lit(f) ? '' : ' is-dim'
                    }${open === key ? ' is-open' : ''}${open && open !== key ? ' is-quiet' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-pressed={open === key}
                    aria-label={`${flowLine(f)}. Show who.`}
                    onClick={() => onOpen(open === key ? null : key)}
                    onKeyDown={(e) => onKey(e, key)}
                    onMouseEnter={(e) => {
                      setAt(f)
                      tip.host.onMouseEnter(e)
                    }}
                    onMouseLeave={tip.host.onMouseLeave}
                    onFocus={(e) => {
                      setAt(f)
                      tip.host.onFocus(e)
                    }}
                    onBlur={tip.host.onBlur}
                  />
                )
              })}
            </g>
            {left.map((k) => (
              <g key={`l${k}`} className={focus && focus !== k ? 'is-dim' : ''}>
                <rect className={`gi-node is-${k}`} x={labelW} y={L[k].y} width={nodeW} height={Math.max(2, L[k].h)} rx={3} />
                <text className="gi-node-label" x={labelW - 10} y={L[k].y + L[k].h / 2 + 4} textAnchor="end">
                  {THEN_LABEL[k]} <tspan className="gi-node-n">{then[k]}</tspan>
                </text>
              </g>
            ))}
            {right.map((k) => {
              const dd = delta(k)
              return (
                <g key={`r${k}`} className={focus && focus !== k ? 'is-dim' : ''}>
                  <rect className={`gi-node is-${k}`} x={x1} y={R[k].y} width={nodeW} height={Math.max(2, R[k].h)} rx={3} />
                  <text className="gi-node-label" x={x1 + nodeW + 10} y={R[k].y + R[k].h / 2 + 4}>
                    <tspan className="gi-node-n">{now[k]}</tspan> {TIER_NAME[k]}
                    {dd !== 0 && (
                      <tspan className={`gi-node-delta ${deltaTone(k, dd)}`}>
                        {' '}
                        {dd > 0 ? `+${dd}` : `−${-dd}`}
                      </tspan>
                    )}
                  </text>
                </g>
              )
            })}
          </svg>
        )}
        {/* The biggest slip, tagged on its band's middle, as the funnel
            tags its biggest drop; on a phone the bands are too short for it,
            and the legend and the banner say it. */}
        {w > 0 && slipBand && x1 - x0 >= 150 && (
          <span
            className={`gi-fun-drop gi-flow-tag${focus && !lit(slipBand.f) ? ' is-dim' : ''}`}
            style={{ left: xm, top: slipBand.mid }}
            aria-hidden
          >
            Biggest slip
          </span>
        )}
        {tip.tip}
      </div>
    </div>
  )
}

/* Who made a move: name, the tier then and now, when they last signed in. */
function MovePeople({ flow }: { flow: Flow }) {
  return (
    <div className="gi-fun-people gi-mv-people">
      <p className="gi-mv-title">{flowLine(flow)}</p>
      <div className="gi-fun-table" role="table" aria-label={flowLine(flow)}>
        <div className="gi-fun-tr gi-mv-tr is-head" role="row">
          <span role="columnheader">Name</span>
          <span role="columnheader">90 days ago</span>
          <span role="columnheader">Today</span>
          <span role="columnheader">Last sign in</span>
        </div>
        <div className="gi-fun-tbody">
          {flow.people.map((m) => (
            <div className="gi-fun-tr gi-mv-tr" role="row" key={m.email}>
              <span className="gi-fun-who" role="cell">
                <span>{m.name}</span>
              </span>
              <span role="cell">
                <span className={`gi-tier-chip is-${m.from}`}>{THEN_LABEL[m.from].replace(' clients', '')}</span>
              </span>
              <span role="cell">
                <span className={`gi-tier-chip is-${m.to}`}>{TIER_NAME[m.to]}</span>
              </span>
              <span className="gi-fun-date" role="cell">
                {m.lastSignIn}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ── 2 · What's changing in their lives ──────────────────────────────────────
   A row per kind of life event: its artwork, its name, a bar as long as the
   clients who logged it, split by whether you've reached out (solid) or not
   yet (pale). A row says its split on hover and lists who on click. */
function EventRow({ e, max, open, onOpen }: { e: EventCount; max: number; open: boolean; onOpen: () => void }) {
  const notYet = e.total - e.reached
  const line = `${e.total} logged ${EVENT_NOUN[e.kind] ?? e.kind.toLowerCase()}: you’ve reached out to ${e.reached}, ${notYet} not yet`
  const t = useFloatTip(line)
  return (
    <div className={`gi-ev${open ? ' is-open' : ''}`}>
      <button type="button" className="gi-ev-row" aria-expanded={open} aria-label={`${line}. Show who.`} onClick={onOpen}>
        <span className="gi-ev-ic" aria-hidden>
          <img src={lifeEventArt(e.kind, e.kind)} alt="" />
        </span>
        <span className="gi-ev-label">{e.kind}</span>
        <span className="gi-ev-track" aria-hidden {...t.host}>
          <span className="gi-ev-bar" style={{ width: `${(e.total / max) * 100}%` }}>
            {e.reached > 0 && <i className="is-reached" style={{ flexGrow: e.reached }} />}
            {notYet > 0 && <i className="is-not" style={{ flexGrow: notYet }} />}
          </span>
        </span>
        <span className="gi-ev-n">{e.total}</span>
      </button>
      {t.tip}
      {open && (
        <ul className="gi-ev-people">
          {e.people.map((p) => (
            <li key={p.name}>
              <span>{p.name}</span>
              <span className={`gi-ev-state${p.reached ? ' is-reached' : ''}`}>
                {p.reached ? 'Reached out' : 'Not yet'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ── 3 · You vs. everyone on Knomee ──────────────────────────────────────────
   A pair of bars per KR dimension, yours over Knomee's, 0–100, the widest
   gap's label marked. */
function DriverBars({ rows, widest }: { rows: { key: DimKey; you: number; all: number }[]; widest: DimKey | null }) {
  return (
    <div className="gi-drv">
      {rows.map((r) => (
        <div className={`gi-cmp-row${r.key === widest ? ' is-gap' : ''}`} key={r.key}>
          <span className="gi-cmp-label">
            <b>{DIM_LABEL[r.key]}</b>
            {r.key === widest && <span className="gi-fun-drop">Widest gap</span>}
            <span className="gi-cmp-q">{DIM_QUESTION[r.key]}</span>
          </span>
          <span className="gi-cmp-bar is-you">
            <i style={{ width: `${Math.max(r.you, 1)}%` }} />
            <b>{r.you}</b>
          </span>
          <span className="gi-cmp-bar is-all">
            <i style={{ width: `${Math.max(r.all, 1)}%` }} />
            <span>{r.all}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

function OpenProduct({ id, icon }: { id: string; icon: ReactNode }) {
  const product = apiProducts.find((x) => x.id === id)
  if (!product) return null
  return (
    <button
      className="gi-nudge-btn"
      type="button"
      onClick={() => {
        window.location.hash = `#/api-store/${product.id}`
      }}
    >
      {icon}
      Open {product.name}
    </button>
  )
}
/* "KnomeeEngagement, which you already have, puts …" */
function productLine(id: string, does: string) {
  const product = apiProducts.find((x) => x.id === id)
  return product ? `${product.name}, ${product.subscribed ? 'which you already have' : 'in the API Store'}, ${does}` : ''
}
const PRODUCT_ICON: Record<string, ReactNode> = {
  goals: <TargetIcon />,
  profile: <PersonIcon />,
  engagement: <BoltIcon color="currentColor" />,
  demographics: <CalendarIcon />,
}

export default function ClientGroupInsights({
  clients,
  focus,
}: {
  /** The book the table shows: converted prospects included. */
  clients: Client[]
  /** The tier the bar above is focused on, and its label. */
  focus: { tierId: Exclude<ClientTier, 'incomplete'>; label: string } | null
}) {
  const tierId = focus?.tierId ?? null
  const moves = useMemo(() => tierMoves(clients), [clients])
  const scope = useMemo(() => (tierId ? clients.filter((c) => c.tier === tierId) : clients), [clients, tierId])
  const events = useMemo(() => lifeEvents(scope), [scope])
  const drivers = useMemo(() => krDrivers(scope), [scope])
  const [openFlow, setOpenFlow] = useState<string | null>(null)
  const [openEvent, setOpenEvent] = useState<string | null>(null)
  /* Who has been sent a check-in this session, so the banner says so. */
  const [checkedIn, setCheckedIn] = useState<string | null>(null)
  const flowOpen = moves.flows.find((f) => flowKey(f) === openFlow) ?? null
  const max = Math.max(1, ...events.counts.map((e) => e.total))

  /* 1's best next action: the biggest slip, and the check-in that answers it. */
  const slip = moves.slip
  const slipKey = slip ? flowKey(slip) : null
  const slipN = slip?.people.length ?? 0
  const slipFirst = slip?.people[0]?.name
  const slipBest: { headline: string; action: string; control: ReactNode } = slip
    ? checkedIn === slipKey
      ? {
          headline: `${slipN} slipped from ${TIER_NAME[slip.from as ScoredTier]} to ${TIER_NAME[slip.to]}.`,
          action: `Check-in sent to all ${slipN} today: their answers land on their profiles, so you see what changed before you call.`,
          control: null,
        }
      : {
          headline: `${slipN} slipped from ${TIER_NAME[slip.from as ScoredTier]} to ${TIER_NAME[slip.to]}.`,
          action: `Send each a Knomee check-in before their next review: three questions on how they feel about money, and you see what changed${
            slipFirst ? `. Start with ${slipFirst}` : ''
          }.`,
          control: (
            <button
              className="gi-nudge-btn"
              type="button"
              onClick={() => {
                setCheckedIn(slipKey)
                toast(`Check-in sent to ${slipN} clients`)
              }}
            >
              <BellIcon />
              Send Check-In
            </button>
          ),
        }
    : {
        headline: 'Nobody slipped a tier in 90 days.',
        action: 'Keep the cadence they’re used to: an engaged client notices a missed check-in before anything else.',
        control: null,
      }

  /* 2's: the kind of event most left unanswered, one play for all of them. */
  const gap = events.gap
  const gapNot = gap ? gap.total - gap.reached : 0
  const demo = 'demographics'

  /* 3's: the widest gap, or a referral when there is none. */
  const widest = drivers?.widest ?? null
  const help = DIM_HELP[widest?.key ?? 'none']

  return (
    <CollapsibleCard
      className="insights-card gi-card is-client"
      icon={<BoltIcon />}
      title="Actionable Insights"
      hint={<HelpTip text="Your clients as a group. Each client is in the table below." />}
      bodyClassName="cmd-body gi-body"
      defaultOpen={false}
    >
      {/* 1 · How the relationships are moving. Always the whole book: a move
          runs between tiers, so focusing one lights its bands rather than
          hiding the rest. */}
      <section className="gi-sec">
        <div className="gi-head">
          <h3 className="gi-title has-icon">
            <FlowIcon color={ACCENT} />
            <span>How your relationships are moving</span>
            <HelpTip text="Each client’s tier 90 days ago beside today’s. A band is the clients who made that move: click one to see who." />
          </h3>
          <span className="gi-move-legend">
            <span>
              <i className="is-up" aria-hidden />
              <b>{moves.up}</b> moved up
            </span>
            <span>
              <i className="is-down" aria-hidden />
              <b>{moves.down}</b> slipped
            </span>
            {moves.fresh > 0 && (
              <span>
                <i className="is-new" aria-hidden />
                <b>{moves.fresh}</b> new
              </span>
            )}
          </span>
        </div>
        <div className="gi-thread gi-flow-card">
          <TierFlow
            flows={moves.flows}
            then={moves.then}
            now={moves.now}
            slip={slip}
            focus={tierId}
            open={openFlow}
            onOpen={setOpenFlow}
          />
          {flowOpen ? <MovePeople flow={flowOpen} /> : <p className="gi-flow-hint">Click a band to see who moved.</p>}
          <BestAction headline={slipBest.headline} control={slipBest.control}>
            {slipBest.action}
          </BestAction>
        </div>
      </section>

      {/* 2 and 3 side by side while the card is wide enough, narrowed by the
          tier bar: what is changing for them, and what drives their KR beside
          everyone on Knomee. */}
      {(events.counts.length > 0 || drivers) && (
        <div className="gi-pair-box">
          <div className={`gi-pair${events.counts.length > 0 && drivers ? ' is-two' : ''}`}>
            {events.counts.length > 0 && (
              <section className="gi-sec">
                <div className="gi-head">
                  <h3 className="gi-title has-icon">
                    <CalendarIcon color={ACCENT} />
                    <span>
                      What’s changing in their lives
                      {focus && (
                        <>
                          {' '}in <span className="gi-title-tier">{focus.label}</span>
                        </>
                      )}
                    </span>
                    <HelpTip text="Life events your clients logged on Knomee in the last 12 months, by kind. Solid: you’ve reached out about it. Pale: not yet." />
                  </h3>
                  <span className="gi-legend">
                    <i className="is-reached" /> Reached out <i className="is-not" /> Not yet
                  </span>
                </div>
                <div className="gi-thread gi-ev-card" key={tierId ?? 'all'}>
                  <p className="gi-ttc-title">
                    {events.logged} of {events.n} logged a life event
                    <span>Last 12 months · click a row to see who</span>
                  </p>
                  <div className="gi-ev-list">
                    {events.counts.map((e) => (
                      <EventRow
                        key={e.kind}
                        e={e}
                        max={max}
                        open={openEvent === e.kind}
                        onOpen={() => setOpenEvent(openEvent === e.kind ? null : e.kind)}
                      />
                    ))}
                  </div>
                  {gap ? (
                    <BestAction
                      headline={`${gapNot} of ${gap.total} who logged ${EVENT_NOUN[gap.kind] ?? gap.kind.toLowerCase()} haven’t heard from you about it.`}
                      control={<OpenProduct id={demo} icon={PRODUCT_ICON[demo]} />}
                    >
                      {EVENT_PLAY[gap.kind] ?? 'Reach out to each about it, in one round, this month.'}{' '}
                      {productLine(demo, 'puts each one’s life events in your CRM.')}
                    </BestAction>
                  ) : (
                    <BestAction headline="You’ve reached out about nearly every one.">
                      Keep it up: a life event answered in its first weeks is the one a client remembers.
                    </BestAction>
                  )}
                </div>
              </section>
            )}

            {drivers && (
              <section className="gi-sec">
                <div className="gi-head">
                  <h3 className="gi-title has-icon">
                    <ChartIcon color={ACCENT} />
                    <span>You vs. everyone on Knomee</span>
                    <HelpTip text={DIMS_BASIS} />
                  </h3>
                  <span className="gi-legend">
                    <i className="is-you" /> You <i className="is-all" /> Knomee
                  </span>
                </div>
                <div className="gi-thread gi-drv-card" key={tierId ?? 'all'}>
                  <p className="gi-ttc-title">
                    What drives the KR
                    <span>{focus ? `${focus.label}’s average` : 'Your clients’ average'} on each KR dimension, 0–100</span>
                  </p>
                  <DriverBars rows={drivers.rows} widest={widest?.key ?? null} />
                  <BestAction
                    headline={
                      widest
                        ? `${DIM_LABEL[widest.key]} trails Knomee: ${widest.you} vs. ${widest.all}.`
                        : 'At or above Knomee on every dimension.'
                    }
                    control={<OpenProduct id={help.product} icon={PRODUCT_ICON[help.product]} />}
                  >
                    {widest ? DIM_ACTION[widest.key] : NO_GAP_ACTION} {productLine(help.product, help.does)}
                  </BestAction>
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </CollapsibleCard>
  )
}
