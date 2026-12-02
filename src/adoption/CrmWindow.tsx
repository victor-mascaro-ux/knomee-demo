/* Week 3: Alex's CRM, once Knomee is connected to it, open on Sarah's
   record. The CRM booked her first meeting and sent its confirmation with
   the Knomee check-in in it; a moment after connecting, her finished
   check-in lands on the record, with a link to her playbook. Knomee feeds
   the CRM; it never stands in for it. A neutral app window (the inbox's
   frame), no CRM's brand. */

import { useEffect, useRef, type CSSProperties } from 'react'
import { financialId } from '../data/financialId'
import type { Prospect } from '../data/prospects'
import { Mark, XIcon } from './icons'
import { ALEX, CRM_RECORD } from './steps'

const TIER: Record<Prospect['tier'], string> = {
  tier1: 'Tier 1 · Ready Now',
  tier2: 'Tier 2 · Considering',
  tier3: 'Tier 3 · Nurture',
  incomplete: 'Incomplete',
}

/* The three questions Knomee drew from her answers: the ones to bring. */
const TO_BRING = financialId.questions.filter((q) => q.knomee).map((q) => q.q)

const ContactIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="8.5" r="3.6" />
    <path d="M4.8 19.5c1.2-3.4 4-5 7.2-5s6 1.6 7.2 5" />
  </svg>
)

export default function CrmWindow({
  contact,
  finished,
  leaving,
  onClose,
  onOpenPlaybook,
}: {
  /** Sarah, as the demo's book has her. */
  contact: Prospect
  /** Knomee's results are on the record. */
  finished: boolean
  leaving: boolean
  onClose: () => void
  onOpenPlaybook: () => void
}) {
  const c = contact
  const r = CRM_RECORD
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    close.current?.focus({ preventScroll: true })
  }, [])
  const i = (n: number) => ({ '--i': n }) as CSSProperties
  return (
    <div
      className={`mail-win in-device crm-win${leaving ? ' leaving' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-crm-name"
    >
      <div className="mail-bar">
        <span className="mail-dots" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <span className="mail-title">
          <ContactIcon />
          Your CRM · Contacts
        </span>
        <button ref={close} className="mail-x" type="button" aria-label="Close" onClick={onClose}>
          <XIcon />
        </button>
      </div>
      {/* The initial and the two lines beside it are one 44px block: the
          name's line and the details' line fill the disc's height. */}
      <div className="crm-head">
        <span className="crm-av" aria-hidden>
          {c.name.charAt(0)}
        </span>
        <div className="crm-id">
          <h2 id="ad-crm-name">{c.name}</h2>
          <span className="crm-meta">
            Prospect · {c.email} · Owner: {ALEX.name}
          </span>
        </div>
      </div>
      <ol className="crm-feed" aria-label="Activity">
        <li style={i(0)}>
          <span className="crm-when">{r.booked}</span>
          <b>First meeting booked</b>
          <span>
            {r.meeting} · by {ALEX.name}
          </span>
        </li>
        <li style={i(1)}>
          <span className="crm-when">{r.sent}</span>
          <b>Confirmation sent</b>
          <span>With the Knomee check-in in it, from this CRM.</span>
        </li>
        {finished ? (
          <li className="crm-knomee" key="done">
            <span className="crm-when">{r.finished}</span>
            <b>
              <Mark />
              Knomee check-in finished
            </b>
            <span>
              KQ {c.kq} · {TIER[c.tier]}
            </span>
            <span className="crm-q-head">Questions to bring</span>
            <ol className="crm-qs">
              {TO_BRING.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
            <button className="crm-link" type="button" onClick={onOpenPlaybook}>
              Open Playbook in Knomee →
            </button>
          </li>
        ) : (
          <li className="crm-wait" key="wait" style={i(2)}>
            <span className="crm-when">Just now</span>
            <b>Knomee connected</b>
            <span>Syncing her check-in…</span>
          </li>
        )}
      </ol>
    </div>
  )
}
