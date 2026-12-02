/* Week 3: Alex's CRM, once Knomee is connected to it, open on a new
   contact's record. The CRM booked the first meeting and sent its
   confirmation with the Knomee check-in in it; a moment later the check-in
   is finished and Knomee's results land on the record. Knomee feeds the CRM;
   it never stands in for it. A neutral app window (the inbox's frame), no
   CRM's brand. */

import { useEffect, useRef, type CSSProperties } from 'react'
import { Mark, XIcon } from './icons'
import { CRM_CONTACT } from './steps'

const ContactIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="8.5" r="3.6" />
    <path d="M4.8 19.5c1.2-3.4 4-5 7.2-5s6 1.6 7.2 5" />
  </svg>
)

export default function CrmWindow({
  finished,
  leaving,
  onClose,
}: {
  /** Knomee's check-in is finished, and on the record. */
  finished: boolean
  leaving: boolean
  onClose: () => void
}) {
  const c = CRM_CONTACT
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
      <div className="crm-head">
        <span className="crm-av" aria-hidden>
          {c.name.charAt(0)}
        </span>
        <div>
          <h2 id="ad-crm-name">{c.name}</h2>
          <span>
            Prospect · {c.email} · Owner: Alex Advisor
          </span>
        </div>
      </div>
      <ol className="crm-feed" aria-label="Activity">
        <li style={i(0)}>
          <span className="crm-when">Today, 9:00 AM</span>
          <b>First meeting booked</b>
          <span>{c.meeting} · by Alex Advisor</span>
        </li>
        <li style={i(1)}>
          <span className="crm-when">Today, 9:01 AM</span>
          <b>Confirmation sent</b>
          <span>With the Knomee check-in in it, from this CRM.</span>
        </li>
        {finished ? (
          <li className="crm-knomee" key="done">
            <span className="crm-when">Today, 4:40 PM</span>
            <b>
              <Mark />
              Knomee check-in finished
            </b>
            <span>
              KQ {c.kq} · {c.tier}
            </span>
            <span className="crm-q-head">Top questions</span>
            <ol className="crm-qs">
              {c.questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
            <span className="crm-link">Open Playbook in Knomee →</span>
          </li>
        ) : (
          <li className="crm-wait" key="wait" style={i(2)}>
            <span className="crm-when">Waiting</span>
            <b>Knomee check-in</b>
            <span>Sent with the confirmation. Not finished yet.</span>
          </li>
        )}
      </ol>
    </div>
  )
}
