/* My Prospects' Actionable Insights: the prospects as a group. How the
   advisor's invitations are doing (a funnel, always the whole book), who they
   are reaching (read from the prospects' own answers, narrowed by the tier bar
   above) and, beside it, how they compare with everyone on Knomee. One
   person's reading and next step is the table's job; the only
   name here is the Nudge banner's under the funnel (the adoption demo's Day 2
   banner, brought into the product): someone who stopped halfway, and one
   button to bring them back. Every figure comes from prospectGroup.ts.

   It arrives when it is opened, not when the page loads (the card starts
   folded): the CSS animates under `.collapse.open`, and the funnel's numbers
   count up once they come into view. Motion in groupInsights.css.

   My Clients and My Candidates keep the shared ActionableInsights card. */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useViewportBand } from '../useViewportBand'
import CollapsibleCard from './CollapsibleCard'
import PieChart from './PieChart'
import { BoltIcon, ChartIcon, CloseIcon, FunnelIcon, KnomeeMark, PeopleIcon, SendIcon } from './icons'
import { BellIcon } from '../adoption/icons'
import { useSlideIndicator } from '../useSlideIndicator'
import useFloatTip from './useFloatTip'
import { prospects, type Prospect } from '../data/prospects'
import { confidenceSegments } from '../data/clients'
import moodWorried from '../assets/moods/worried.svg'
import moodNeutral from '../assets/moods/neutral.svg'
import moodGreat from '../assets/moods/great.svg'
import {
  bookFunnel,
  groupProfile,
  invitationFunnel,
  reachingVsKnomee,
  TOPIC_TITLE,
  type Level,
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

/* A step's share of the step before it. The pill says the percent; its tip
   says the people ("54 of 68 who clicked"), above the pill, on <body>, so it
   never covers the step's Biggest drop tag or the card's edge clips it. */
function StepPill({ rate, tip }: { rate: number; tip: string }) {
  const t = useFloatTip(tip)
  return (
    <span className="gi-step-pill" tabIndex={0} aria-label={tip} {...t.host}>
      {rate}%{t.tip}
    </span>
  )
}

function HelpTip({ text }: { text: string }) {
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

/* The pie's two answers, the advisor's people over everyone on Knomee, each
   an average of 5, then what to do about the widest gap. */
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
      <p className="gi-thread-insight">
        <KnomeeMark size={18} color="var(--k-grape)" />
        <span>{vs.action}</span>
      </p>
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
  readyNow,
  nudge,
}: {
  /** The tier the bar above is focused on: its people, its label. */
  focus: { tierId: 'tier1' | 'tier2' | 'tier3'; label: string } | null
  /** Prospects converted to clients this session, on top of the book's own. */
  convertedNow?: number
  /** Another book (the adoption demo's, which changes step by step): its
      funnel and its readings from its own rows. The standing book's when
      not passed. */
  rows?: Prospect[]
  /** A control at the end of the leak's banner (the adoption demo's Nudge). */
  leakAction?: ReactNode
  /** Opens a warmer invite to share, when the leak is people who opened the
      link and never started (the standing book's Rewrite Invite). */
  onRewriteInvite?: () => void
  /** Who completed and hasn't become a client: start with the Ready Now. The
      count of Tier 1, whether the table shows only them, and the button that
      shows them (or everyone again). */
  readyNow?: { count: number; showing: boolean; onShow: () => void }
  /** Someone who stopped halfway: the banner on top, and its Nudge. */
  nudge?: { name: string; sent: boolean; onNudge: () => void }
}) {
  const book = rows ?? prospects
  const { steps, leak } = useMemo(
    () => (rows ? bookFunnel(rows) : invitationFunnel(convertedNow)),
    [rows, convertedNow],
  )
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
  /* Completed but not a client yet: still prospects, so not a drop, but
     where the advisor's next meetings are. */
  const waiting =
    (steps.find((x) => x.key === 'completed')?.count ?? 0) - (steps.find((x) => x.key === 'converted')?.count ?? 0)
  const leakControl =
    leakAction ??
    (leak?.at === 'started' && onRewriteInvite ? (
      <button className="gi-nudge-btn" type="button" onClick={onRewriteInvite}>
        <PencilIcon />
        Rewrite Invite
      </button>
    ) : null)

  return (
    <CollapsibleCard
      className="insights-card gi-card"
      icon={<BoltIcon color="#7639a1" />}
      title="Actionable Insights"
      hint={<HelpTip text="Your prospects as a group. Each person is in the table below." />}
      bodyClassName="cmd-body gi-body"
      /* Folded unless a banner has something to do (a Nudge): then it opens
         on it. */
      defaultOpen={(leakAction != null && leak != null) || (nudge != null && !nudge.sent)}
    >
      {/* 1 · The funnel. It always counts everyone: a tier only exists once
          someone completes, so the bar above cannot narrow it. Each step's
          pill is its share of the step before. Headed like the sections
          under it: icon, title, and what it counts on the right. */}
      <section className={`gi-sec${focus ? ' is-lensed' : ''}`}>
        <div className="gi-head">
          <h3 className="gi-title has-icon">
            <SendIcon color="var(--k-grape)" />
            <span>How your invitations are doing</span>
          </h3>
          <span className="gi-sub">All time</span>
        </div>
        <ol className="gi-funnel">
          {steps.map((s, i) => (
            <li
              key={s.key}
              className={`gi-step gi-step-${i + 1}${leak?.at === s.key ? ' is-leak' : ''}${
                s.key === 'converted' ? ' is-won' : ''
              }`}
            >
              <span className="gi-step-label">{s.label}</span>
              {/* The number and the biggest drop's pill share a row, the pill's
                  foot on the digits' baseline. */}
              <span className="gi-step-row">
                <span className="gi-step-num">
                  <CountUp to={s.count} />
                </span>
                {leak?.at === s.key && <span className="gi-leak-tag">Biggest drop</span>}
              </span>
              {s.rate != null && i > 0 && (
                <StepPill rate={s.rate} tip={`${s.count} of ${steps[i - 1].count} ${s.of}`} />
              )}
            </li>
          ))}
        </ol>
        {/* The one person who needs the advisor today, under the funnel step
            they stopped at: the adoption demo's Day 2 banner. Nudge opens the
            resend email; once sent, it says so. */}
        {nudge && (
          <p className="gi-callout has-action gi-nudge">
            <span className="gi-callout-msg">
              <KnomeeMark size={18} color="var(--k-grape)" />
              {nudge.sent ? (
                <span>
                  <b>{nudge.name} nudged today.</b> You’ll see when {nudge.name.split(' ')[0]} finishes.
                </span>
              ) : (
                <span>
                  <b>{nudge.name} stopped halfway.</b> Nudge {nudge.name.split(' ')[0]} to finish while it’s fresh.
                </span>
              )}
            </span>
            {!nudge.sent && (
              <span className="gi-callout-act">
                <button className="gi-nudge-btn" type="button" onClick={nudge.onNudge}>
                  <BellIcon />
                  Nudge
                </button>
              </span>
            )}
          </p>
        )}
        {leak &&
          (leakControl ? (
            /* With a control at its end: the mark and the words are one group,
               the mark on the first line; the group and the control are
               centred on each other. */
            <p className="gi-callout has-action">
              <span className="gi-callout-msg">
                <KnomeeMark size={18} color="var(--k-grape)" />
                <span>
                  <b>{leak.headline}</b> {leak.action}
                </span>
              </span>
              <span className="gi-callout-act">{leakControl}</span>
            </p>
          ) : (
            <p className="gi-callout">
              <KnomeeMark size={18} color="var(--k-grape)" />
              <span>
                <b>{leak.headline}</b> {leak.action}
              </span>
            </p>
          ))}
        {/* The last step: who finished and isn't a client yet. Not a drop,
            they're the table's prospects; the button narrows the table to the
            Ready Now. It stays lit while it filters, as its own doing. */}
        {readyNow && waiting > 0 && (
          <p className="gi-callout has-action gi-ready">
            <span className="gi-callout-msg">
              <KnomeeMark size={18} color="var(--k-grape)" />
              <span>
                <b>{waiting} completed but haven’t become clients.</b> Start with your {readyNow.count} Ready Now.
              </span>
            </span>
            <span className="gi-callout-act">
              <button className="gi-nudge-btn" type="button" aria-pressed={readyNow.showing} onClick={readyNow.onShow}>
                <FunnelIcon />
                {readyNow.showing ? 'Show Everyone' : 'Show Ready Now'}
              </button>
            </span>
          </p>
        )}
        {focus && <p className="gi-note">Not filtered by tier.</p>}
      </section>

      {/* 2 and 3, side by side while the card is wide enough: who they are,
          and how that compares with everyone on Knomee. Each its own section;
          narrower, the comparison goes under. */}
      {(group.threads.length > 0 || vs) && (
      <div className="gi-pair-box">
      <div className={`gi-pair${group.threads.length > 0 && vs ? ' is-two' : ''}`}>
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
              {/* The insight line: what to do about the answer that leads. */}
              {leadThread && (
                <p className="gi-thread-insight">
                  <KnomeeMark size={18} color="var(--k-grape)" />
                  <span>{leadThread.action}</span>
                </p>
              )}
            </div>
          )}
        </div>
      </section>
      )}

      {/* 3 · The same two answers beside everyone who took the Confidence
          Adventure. It follows the tier bar with the pie. */}
      {vs && (
        <section className="gi-sec">
          <div className="gi-head">
            <h3 className="gi-title has-icon">
              <ChartIcon color="var(--k-grape)" />
              <span>You vs. everyone on Knomee</span>
              <HelpTip text={vs.basis} />
            </h3>
            <span className="gi-legend" aria-hidden>
              <i className="is-you" /> You <i className="is-all" /> Knomee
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
