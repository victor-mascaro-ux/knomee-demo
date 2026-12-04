// Inline SVG icons used across the Prospects dashboard.
// Sized via CSS (width/height) and inherit color via `currentColor` unless noted.

export function KnomeeMark({ size = 26, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" fill="none" aria-hidden>
      <circle cx="13" cy="13" r="12" stroke={color} strokeWidth="1.6" />
      <circle cx="13" cy="13" r="4.3" fill={color} />
      <circle cx="13" cy="13" r="8.1" stroke={color} strokeWidth="1.4" opacity="0.55" />
    </svg>
  )
}

export function HouseIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M3 11 12 4l9 7" />
      <path d="M5.5 9.2V19h13V9.2" />
      <path d="M10 19v-3.4a2 2 0 0 1 4 0V19" />
    </svg>
  )
}

export function ChartIcon({ color = '#086375' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path d="M2 15.5h14" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <rect x="3" y="9" width="2.6" height="5" rx="0.6" fill={color} />
      <rect x="7.7" y="5.5" width="2.6" height="8.5" rx="0.6" fill={color} />
      <rect x="12.4" y="2.5" width="2.6" height="11.5" rx="0.6" fill={color} />
    </svg>
  )
}

/* The dashboard tabs' set, drawn like ChartIcon (Analytics): solid shapes,
   the same 18 grid and baseline. Each is its own silhouette, so the tabs read
   apart at 16px: a briefcase for the candidates a firm recruits, a lens for
   the prospects an advisor looks for, two people for the clients they have.
   (A person each with a small mark beside it — a plus, a lens — all looked
   the same.) */
export function BriefcaseIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path d="M6.6 5.4V4A1.4 1.4 0 0 1 8 2.6h2A1.4 1.4 0 0 1 11.4 4v1.4" stroke={color} strokeWidth="1.6" />
      <path d="M2 9V6.8a1.6 1.6 0 0 1 1.6-1.6h10.8A1.6 1.6 0 0 1 16 6.8V9z" fill={color} />
      <path d="M2 10.2h14v3.7a1.6 1.6 0 0 1-1.6 1.6H3.6A1.6 1.6 0 0 1 2 13.9z" fill={color} />
      <rect x="7.8" y="8.1" width="2.4" height="3" rx="0.7" fill={color} />
    </svg>
  )
}

export function LensIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <circle cx="7.8" cy="7.8" r="5" stroke={color} strokeWidth="2" />
      <path d="m11.7 11.7 3.4 3.4" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

/* The one behind is cut where the front one overlaps it, so both stay solid
   and the pair still reads as two. */
/* Invitations sent: a paper plane, solid like PeopleIcon and ChartIcon, so
   the Actionable Insights section heads are one set, each its own
   silhouette. Its two wings part along the fold. */
export function SendIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path d="M1.4 8.4 16.6 1.4 7.3 10.5z" fill={color} />
      <path d="M8.6 11.4 16.6 1.4l-4 15.2z" fill={color} />
      <path d="M7.2 11.8 8 12.6l-1.6 3.6z" fill={color} />
    </svg>
  )
}

/* The Invite modal's three ways to invite, solid like the insights' section
   heads, each its own silhouette: an envelope for the email, one person for
   a link made for one person, three joined dots for the link shared with
   anyone. The envelope's flap is cut from its body by a gap, not drawn on. */
export function MailIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path d="M2.5 4.4 9 9.3l6.5-4.9A1.6 1.6 0 0 0 14.4 3.4H3.6a1.6 1.6 0 0 0-1.1.4z" fill={color} />
      <path d="M2 6.5v7.1a1.6 1.6 0 0 0 1.6 1.6h10.8a1.6 1.6 0 0 0 1.6-1.6V6.5l-7 5.3z" fill={color} />
    </svg>
  )
}

export function PersonIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <circle cx="9" cy="5.4" r="3.3" fill={color} />
      <path d="M2.8 16.2a6.2 6.2 0 0 1 12.4 0z" fill={color} />
    </svg>
  )
}

export function ShareIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path d="M13.2 4.2 4.8 9l8.4 4.8" stroke={color} strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="13.4" cy="4" r="2.6" fill={color} />
      <circle cx="4.6" cy="9" r="2.6" fill={color} />
      <circle cx="13.4" cy="14" r="2.6" fill={color} />
    </svg>
  )
}

export function PeopleIcon({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <circle cx="6.2" cy="5.8" r="2.8" fill={color} />
      <path d="M1.2 15.5a5 5 0 0 1 10 0z" fill={color} />
      <circle cx="12.8" cy="7" r="2.3" fill={color} />
      <path d="M11.08 11.67A4.2 4.2 0 0 1 17 15.5h-4.6a6.2 6.2 0 0 0-1.32-3.83z" fill={color} />
    </svg>
  )
}

export function BoltIcon({ color = '#086375' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path
        d="M9.8 1.5 3.5 10h4.2l-1.5 6.5L14 7.5H9.3l0.5-6z"
        fill={color}
      />
    </svg>
  )
}

export function ChevronUp() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M3 8.5 7 4.5l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ChevronDown() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M3 5.5 7 9.5l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ChevronRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M5 3 9 7l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="5.2" stroke="currentColor" strokeWidth="1.5" />
      <path d="m12 12 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function DownloadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path d="M9 2.5v8.5m0 0 3-3m-3 3-3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 13.5h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function LightningIcon({ color = '#ffffff' }: { color?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path d="M10 1.5 4 10h3.4l-1 6.5L14 8h-4l0-6.5z" fill={color} />
    </svg>
  )
}

export function DotsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <circle cx="4" cy="9" r="1.4" fill="currentColor" />
      <circle cx="9" cy="9" r="1.4" fill="currentColor" />
      <circle cx="14" cy="9" r="1.4" fill="currentColor" />
    </svg>
  )
}

export function InfoIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <circle cx="6" cy="6" r="5.2" stroke="currentColor" strokeWidth="1" />
      <path d="M6 5.2v3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="6" cy="3.6" r="0.7" fill="currentColor" />
    </svg>
  )
}

export function TargetIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8" cy="8" r="1.1" fill="currentColor" />
    </svg>
  )
}

export function TierBarsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="1.5" y="2" width="13" height="3.2" rx="1.4" fill="#086375" />
      <rect x="1.5" y="6.4" width="10" height="3.2" rx="1.4" fill="#5B97A1" />
      <rect x="1.5" y="10.8" width="6" height="3.2" rx="1.4" fill="#B18FD4" />
    </svg>
  )
}

export function FunnelIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M1.5 2.5h13l-4.7 5.6V14l-3.6-1.8V8.1L1.5 2.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}

export function MegaphoneIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M2 6.5v3l2 .5v2.5l2 .3V10l7 2.5v-9L6 6H4a2 2 0 0 0-2 .5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  )
}

export function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function WarnIcon({ color = '#f59e0b' }: { color?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill={color} aria-hidden>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <line x1="12" y1="17" x2="12.01" y2="17" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

export function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

export function BurgerMenu() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden>
      <path
        d="M4 7.5h18M4 13h18M4 18.5h18"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function CaretDown() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
      <path d="M2.5 4 5 6.5 7.5 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
