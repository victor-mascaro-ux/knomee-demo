/* My Prospects' Actionable Insights: the prospects as a group. How the
   advisor's invitations are doing (a funnel, always the whole book), who they
   are reaching (read from the prospects' own answers, narrowed by the tier bar
   above), and how that compares with everyone on Knomee (the whole book
   again). One person's reading and next step is the table's job; the only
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
import { BoltIcon, CloseIcon, KnomeeMark, PeopleIcon } from './icons'
import { BellIcon } from '../adoption/icons'
import { prospects, type Prospect } from '../data/prospects'
import {
  bookFunnel,
  groupProfile,
  invitationFunnel,
  knomeeComparison,
  TOPIC_TITLE,
  type CompareRow,
  type SplitPart,
  type Thread,
  type Topic,
} from '../data/prospectGroup'
import './groupInsights.css'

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

/* The tones as the pie’s fills: the light steps of knomee’s main colours
   (README, "Pie charts are one style"). Plum, grape and ocean themselves
   are too dark to fill a 168px pie. */
const TONE_FILL: Record<SplitPart['tone'], string> = {
  plum: 'var(--k-lilac)',
  grape: '#dcc6ee',
  bolt: 'var(--k-violet-new)',
  ocean: 'var(--k-steel)',
  teal: 'var(--k-aqua)',
  mist: 'var(--k-pearl)',
}

/* One answer, side by side: the advisor's prospects over everyone on Knomee. */
function Compared({ kicker, rows }: { kicker: string; rows: CompareRow[] }) {
  return (
    <div className="gi-cmp-group">
      <span className="gi-kicker">{kicker}</span>
      {rows.map((r) => (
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
  )
}

/* What each chart asked, in the words the prospect saw. */
const ASKED: Record<Topic, string> = {
  purpose: 'Financial Joy: “I want money to help me with…”',
  giving: 'Financial Joy: “I want money to help me with…”',
  status: 'Financial Joy: “I want money to help me with…”',
  posture: 'Confidence: how they feel about their money today',
  advisor: 'Confidence: “An advisor improves my confidence”',
  resilience: 'Confidence: “I can weather a shock”',
  goals: 'Confidence: “I can achieve my goals”',
  gap: 'Confidence: their goals, against their money today',
  permission: 'Confidence: secure today, against spending on joy',
  joy: 'Confidence: how much they spend on what brings joy',
  regret: 'Confidence: “I regret or second-guess my financial decisions”',
  vision: 'Future You and Goals: how clearly they see their future',
}

/* How these charts work, opened by the (?) beside Who you're reaching. It
   takes the first chart on screen apart (what was asked, how the advisor's
   own prospects answered, what to do), then says in two sentences why these
   four, and lists the rest. A DS modal (README): plum header, white body, one
   full-width pill to close, portalled to <body> and placed by
   useViewportBand. */
function RulesModal({
  example,
  size,
  shown,
  onClose,
}: {
  example: Thread
  size: number
  shown: Topic[]
  onClose: () => void
}) {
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
  const all = Object.keys(TOPIC_TITLE) as Topic[]
  const rest = all.filter((t) => !shown.includes(t))
  const total = example.split.reduce((a, p) => a + p.count, 0) || 1
  const top = [...example.split].sort((a, b) => b.count - a.count).slice(0, 2)
  return createPortal(
    <div className="modal-backdrop" style={bandStyle} onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="gi-rules-title">
      <div className="modal explain-modal gi-rules-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title" id="gi-rules-title">
            How These Charts Work
          </h2>
          <button className="modal-close" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body explain-body gi-rules-body">
          <section className="ex-sec">
            <h3 className="ex-h">Each chart has three parts</h3>
            <div className="gi-ex">
              <span className="gi-ex-title">{TOPIC_TITLE[example.topic]}</span>
              <ol className="gi-ex-parts">
                <li>
                  <span className="gi-ex-n">1</span>
                  <div>
                    <span className="gi-ex-k">What they were asked</span>
                    <p>{ASKED[example.topic]}</p>
                  </div>
                </li>
                <li>
                  <span className="gi-ex-n">2</span>
                  <div>
                    <span className="gi-ex-k">
                      How your {size} {size === 1 ? 'prospect' : 'prospects'} answered
                    </span>
                    <span className="gi-ex-bar" aria-hidden>
                      {example.split.map((p) => (
                        <i key={p.label} style={{ flexGrow: p.count, background: TONE_FILL[p.tone] }} />
                      ))}
                    </span>
                    <p>
                      {top.map((p, k) => (
                        <span key={p.label}>
                          {k > 0 && ' · '}
                          {p.label} <b>{Math.round((p.count / total) * 100)}%</b>
                        </span>
                      ))}
                    </p>
                  </div>
                </li>
                <li>
                  <span className="gi-ex-n">3</span>
                  <div>
                    <span className="gi-ex-k">What to do about it</span>
                    <p>{example.action}</p>
                  </div>
                </li>
              </ol>
            </div>
          </section>
          <section className="ex-sec">
            <h3 className="ex-h">Why these four</h3>
            <p className="ex-text">
              What their money is for always comes first. The other three are the ones that cover the most of your
              prospects. Pick a tier above and they’re redrawn for it.
            </p>
          </section>
          {rest.length > 0 && (
            <section className="ex-sec">
              <h3 className="ex-h">The other {rest.length} it can show</h3>
              <div className="gi-chips">
                {rest.map((t) => (
                  <span className="gi-chip" key={t}>
                    {TOPIC_TITLE[t]}
                  </span>
                ))}
              </div>
            </section>
          )}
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
  /** Someone who stopped halfway: the banner on top, and its Nudge. */
  nudge?: { name: string; sent: boolean; onNudge: () => void }
}) {
  const book = rows ?? prospects
  const { steps, leak } = useMemo(
    () => (rows ? bookFunnel(rows) : invitationFunnel(convertedNow)),
    [rows, convertedNow],
  )
  const tierId = focus?.tierId
  const group = useMemo(
    () => groupProfile(tierId ? book.filter((p) => p.tier === tierId) : book, tierId ? 'tier' : 'book'),
    [book, tierId],
  )
  /* Setting a book beside everyone on Knomee says something only once it
     has a few finished people in it: under five, no comparison. */
  const cmp = useMemo(
    () => (book.filter((p) => p.kq !== null).length >= 5 ? knomeeComparison(book) : null),
    [book],
  )
  const [rulesOpen, setRulesOpen] = useState(false)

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
          pill is its share of the step before. */}
      <section className={`gi-sec${focus ? ' is-lensed' : ''}`}>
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
              {s.rate != null && (
                <span className="gi-step-pill tt tt-end" data-tip={`${s.rate}% ${s.of}`}>
                  {s.rate}%
                </span>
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
          (leakAction ? (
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
              <span className="gi-callout-act">{leakAction}</span>
            </p>
          ) : (
            <p className="gi-callout">
              <KnomeeMark size={18} color="var(--k-grape)" />
              <span>
                <b>{leak.headline}</b> {leak.action}
              </span>
            </p>
          ))}
        {focus && <p className="gi-note">Not filtered by tier.</p>}
      </section>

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
              aria-label="How these charts work"
              onClick={() => setRulesOpen(true)}
            >
              ?
            </button>
          </h3>
          <span className="gi-sub">
            {group.size} {group.size === 1 ? 'prospect' : 'prospects'}
          </span>
        </div>
        <div className="gi-threads" key={tierId ?? 'all'}>
          {group.threads.map((t) => (
            <div className="gi-thread" key={t.key}>
              {/* Named for what it measures; the split and the action say
                  what was found. */}
              <span className="gi-thread-head">{TOPIC_TITLE[t.topic]}</span>
              <PieChart
                label={`${TOPIC_TITLE[t.topic]}: ${t.split.map((p) => `${p.count} ${p.label}`).join(', ')}`}
                slices={t.split.map((p) => ({ label: p.label, value: p.count, color: TONE_FILL[p.tone] }))}
              />
              {/* The insight line: what to do about this card's finding. */}
              <p className="gi-thread-insight">
                <KnomeeMark size={18} color="var(--k-grape)" />
                <span>{t.action}</span>
              </p>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* 3 · Am I reaching the people I meant to? There is no stated target
          to score against, so the book is set beside everyone who takes the
          same Adventures. Whole book only: the respondents have no tiers. */}
      {cmp && (
        <section className={`gi-sec${focus ? ' is-lensed' : ''}`}>
          <div className="gi-head">
            <h3 className="gi-title">
              You vs. everyone on Knomee <HelpTip text={cmp.basis} />
            </h3>
            <span className="gi-legend" aria-hidden>
              <i className="is-you" /> You <i className="is-all" /> Knomee
            </span>
          </div>
          <div className="gi-compare">
            {cmp.joy.length > 0 && <Compared kicker="Want money for" rows={cmp.joy} />}
            {cmp.confidence.length > 0 && <Compared kicker="Confidence, of 5" rows={cmp.confidence} />}
          </div>
          <p className="gi-callout">
            <KnomeeMark size={18} color="var(--k-grape)" />
            <span>
              <b>{cmp.finding}</b> {cmp.action}
            </span>
          </p>
          {focus && <p className="gi-note">Not filtered by tier.</p>}
        </section>
      )}
      {rulesOpen && group.threads[0] && (
        <RulesModal
          example={group.threads[0]}
          size={group.size}
          shown={group.threads.map((t) => t.topic)}
          onClose={() => setRulesOpen(false)}
        />
      )}
    </CollapsibleCard>
  )
}
