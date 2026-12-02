/* The demo's additions to the product's own prospects screen, set into it
   through its optional slots: the Nudge on Sarah's row when she stops halfway
   (Top Action) and Actionable Insights open on it that day. Their controls are marked data-ad-live: they are part of the
   story in an app that is otherwise inert. */

import CollapsibleCard from '../components/CollapsibleCard'
import { BoltIcon, KnomeeMark } from '../components/icons'
import { BellIcon, CheckIcon } from './icons'

/** Sarah's Top Action while she is halfway: how far she got, and Nudge. */
export function NudgeCell({ text, sent, onNudge }: { text: string; sent: boolean; onNudge: () => void }) {
  if (sent)
    return (
      <span className="ad-nudged">
        <CheckIcon />
        Nudged today
      </span>
    )
  return (
    <span className="ad-nudge-cell" data-ad-live>
      <span>{text}</span>
      <button className="ad-nudge-btn" type="button" onClick={onNudge}>
        <BellIcon />
        Nudge
      </button>
    </span>
  )
}

/** The Nudge alone, or "Nudged today" once sent: the end of Week 3's
    Actionable Insights banner, which sends the link to every Incomplete
    Profile below ("Nudge All" while more than one is left). */
export function NudgeButton({ sent, onNudge, label = 'Nudge' }: { sent: boolean; onNudge: () => void; label?: string }) {
  if (sent)
    return (
      <span className="ad-nudged">
        <CheckIcon />
        Nudged today
      </span>
    )
  return (
    <button className="ad-nudge-btn" type="button" data-ad-live onClick={onNudge}>
      <BellIcon />
      {label}
    </button>
  )
}

/** Day 2: Actionable Insights, open, with the one thing that needs Alex:
    Sarah stopped halfway. The card is the product's own; its banner is the
    design system's one banner style, its button the row's Nudge. */
export function NudgeInsights({ sent, onNudge }: { sent: boolean; onNudge: () => void }) {
  return (
    <CollapsibleCard
      className="insights-card gi-card"
      icon={<BoltIcon color="#7639a1" />}
      title="Actionable Insights"
      bodyClassName="cmd-body gi-body"
      defaultOpen
    >
      <p className="gi-callout ad-nudge-banner" data-ad-live>
        {/* The mark and the words are one group, the mark on the first
            line; the group and the button are centred on each other. */}
        <span className="ad-nudge-msg">
          <KnomeeMark size={18} color="var(--k-grape)" />
          {sent ? (
            <span>
              <b>Sarah nudged today.</b> You’ll see when she finishes.
            </span>
          ) : (
            <span>
              <b>Sarah stopped halfway.</b> Nudge her to finish before Friday.
            </span>
          )}
        </span>
        {!sent && (
          <button className="ad-nudge-btn" type="button" onClick={onNudge}>
            <BellIcon />
            Nudge
          </button>
        )}
      </p>
    </CollapsibleCard>
  )
}
