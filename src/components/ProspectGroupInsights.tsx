/* My Prospects' Actionable Insights: the prospects as a group. How the
   advisor's invitations are doing (a funnel, always the whole book), who they
   are reaching (read from the prospects' own answers, narrowed by the tier bar
   above), and how that compares with everyone on Knomee (the whole book
   again). One person's reading and next step is the table's job, so nobody is
   named here. Every figure comes from prospectGroup.ts.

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
import { prospects, type Prospect } from '../data/prospects'
import {
  bookFunnel,
  groupProfile,
  invitationFunnel,
  knomeeComparison,
  TOPIC_TITLE,
  type CompareRow,
  type SplitPart,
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

/* How the Who you're reaching charts are built and chosen, opened from the
   (?) beside the title. A DS modal (README): plum header, white body, one
   full-width pill to close. Portalled to <body> and placed by
   useViewportBand, like every modal in the app. */
function RulesModal({ onClose }: { onClose: () => void }) {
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
            How These Charts Are Chosen
          </h2>
          <button className="modal-close" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body explain-body">
          <section className="ex-sec">
            <h3 className="ex-h">What they read</h3>
            <p className="ex-text">
              Only what Knomee asks your prospects: what they want money for (Financial Joy), how they feel about
              money (Confidence), and how clearly they see their future (Future You and Goals).
            </p>
          </section>
          <section className="ex-sec">
            <h3 className="ex-h">How a chart is built</h3>
            <p className="ex-text">
              Each chart is a rule run on those answers. It only shows when it covers at least 2 people and enough of
              the group, 10 to 25% depending on the rule. The pie shows how the group splits; the line under it says
              what to do about it.
            </p>
          </section>
          <section className="ex-sec">
            <h3 className="ex-h">Which four you see</h3>
            <ol className="gi-rules-steps">
              <li>What their money is for always comes first.</li>
              <li>One chart per topic.</li>
              <li>
                The other three are the strongest: the share of the group each covers, weighted by how much it changes
                your next step. Good news counts a little less.
              </li>
            </ol>
          </section>
          <section className="ex-sec">
            <h3 className="ex-h">Tiers</h3>
            <p className="ex-text">
              Pick a tier in Top Line Metrics and the charts are rebuilt for that tier. Advice about your invite turns
              into advice for the conversation.
            </p>
          </section>
          <section className="ex-sec">
            <h3 className="ex-h">Charts it can show</h3>
            <p className="ex-text">{Object.values(TOPIC_TITLE).join(' · ')}</p>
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
      /* Folded unless its banner has something to do (the adoption demo's
         Nudge): then it opens on it. */
      defaultOpen={leakAction != null && leak != null}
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
              aria-label="How these charts are chosen"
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
                <KnomeeMark size={16} color="var(--k-grape)" />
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
      {rulesOpen && <RulesModal onClose={() => setRulesOpen(false)} />}
    </CollapsibleCard>
  )
}
