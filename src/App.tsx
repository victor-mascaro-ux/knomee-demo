import {
  Fragment,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { avatarSources, clientProfile } from './data/clientProfile'
import { hasProfile } from './data/memberProfiles'
import type { HouseholdMember } from './data/clientProfile'
import { financialId } from './data/financialId'
import { prospects, prospectStats, tierGroups, type Prospect, type Tier } from './data/prospects'
import { clientReadings } from './data/clientSegments'
import {
  modelClusters,
  CLUSTER_KEYS,
  utmKeys,
  impactStats,
  byTier,
  MIN_SAMPLE,
  outcomes,
  attribution,
  marketingEffectiveness,
  buildFunnel,
  engagement,
  dropReadings,
  bySource,
  experiments,
  currentConfigSince,
  type ClusterSeg,
  type Segment,
  type Experiment,
} from './data/analytics'
import {
  advisors,
  adminSummary,
  adoptionStages,
  convDistribution,
  unactivated,
} from './data/admin'
import {
  CLIENT_ANNUAL_RATE,
  CONVERSION_RATE,
  currency,
  billingBook,
  billingHistory,
  billingLifetime,
} from './data/billing'
import {
  baseClients,
  clientTierGroups,
  convertedClient,
  AVG_KR_SCORE,
  confidenceScore,
  confidenceSegments,
  activeSeries,
  activeThisWeek,
  type Client,
  type ClientTier,
} from './data/clients'
import {
  KnomeeMark,
  ChartIcon,
  BoltIcon,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  SearchIcon,
  DownloadIcon,
  PlusIcon,
  LightningIcon,
  CaretDown,
  WarnIcon,
  CheckIcon,
  CloseIcon,
  LockIcon,
  TargetIcon,
  TierBarsIcon,
  FunnelIcon,
  HouseIcon,
  BriefcaseIcon,
  LensIcon,
  PeopleIcon,
  MailIcon,
  PersonIcon,
  ShareIcon,
} from './components/icons'
import SegmentationScreen from './screens/SegmentationScreen'
import ProspectProfileScreen from './screens/ProspectProfileScreen'
import ClientExperienceScreen from './screens/ClientExperienceScreen'
import ClientMobileScreen from './screens/ClientMobileScreen'
import AdvisorFlowScreen from './screens/AdvisorFlowScreen'
import AdvisorSelfScreen from './screens/AdvisorSelfScreen'
import AdvisorDirectoryScreen from './screens/AdvisorDirectoryScreen'
import {
  dropJoined,
  entryOf,
  listJoined,
  noteJoined,
  readEntry,
  readInvite,
  type Entry,
  type Invite,
  type Joined,
} from './data/advisorDirectory'
import { candidates, type Candidate } from './data/candidates'
import type { LiveCandidate } from './data/liveCandidates'
import { emptyAnswers, sampleAnswers } from './data/advisorAnswers'
import { backToProfile, isPhoneScreen, openExperience, setDeviceMode, useDeviceMode } from './deviceMode'
import { advisorAdventures } from './data/advisorFlow'
import AdvisorProfileScreen from './screens/AdvisorProfileScreen'
import FirmCandidatesScreen, { joinKey } from './screens/FirmCandidatesScreen'
import FirmAnalyticsScreen from './screens/FirmAnalyticsScreen'
import ActivationAnalyticsScreen from './screens/ActivationAnalyticsScreen'
import CandidateAnalyticsScreen from './screens/CandidateAnalyticsScreen'
import { firmFeeRate, revenueFrom } from './data/activation'
import ApiStoreScreen from './screens/ApiStoreScreen'
import TierLegend from './components/TierLegend'
import CollapsibleCard from './components/CollapsibleCard'
import ActionableInsights from './components/ActionableInsights'
import ProspectGroupInsights from './components/ProspectGroupInsights'
import { useViewportBand } from './useViewportBand'
import { segmentTip } from './data/prospectSegments'
import RowMenu from './components/RowMenu'
import TabMenu from './components/TabMenu'
import FeedbackButton, { useFlash } from './components/FeedbackButton'
import useFloatTip from './components/useFloatTip'
import PieChart from './components/PieChart'
import { toast } from './toast'
import { scrollPageToTop } from './reviewBridge'
import ClientProfileScreen from './screens/ClientProfileScreen'
import HouseholdScreen from './screens/HouseholdScreen'
import TopBar from './components/TopBar'
import FamilyModal from './screens/FamilyModal'
import type { NewMember } from './screens/FamilyModal'
import moodWorried from './assets/moods/worried.svg'
import moodUnsure from './assets/moods/unsure.svg'
import moodNeutral from './assets/moods/neutral.svg'
import moodGood from './assets/moods/good.svg'
import moodGreat from './assets/moods/great.svg'
import { CLIENT_BRANDS, type ClientBrand } from './components/clientBrands'
import {
  INVITE_EMAILS,
  placeholdersIn,
  toolkitFirmName,
  type InviteEmail,
  PROSPECT_RESEND_EMAIL,
} from './data/inviteEmails'
import { segModels, segMethod } from './data/segmentation'
import { advisor as candidate } from './data/advisorFlow'
import { useSlideIndicator } from './useSlideIndicator'
import AdoptionDemo from './adoption/AdoptionDemo'
import EmptyIntercom from './adoption/EmptyIntercom'
import { CheckIcon as NudgedCheck } from './adoption/icons'

/* Under this share, a bar is narrower than the label it would have to hold,
   so the label steps outside it instead of going white on a pale track. */
const THR_INSIDE = 18


type Screen = 'prospects' | 'clients' | 'analytics'

const initial = (name: string) => name.trim().charAt(0).toUpperCase()

// Shared name + chevron (+ optional "new" tag) so the Prospects and Clients
// tables render the label identically and the arrow stays aligned with the name.
function NameLink({
  name,
  onClick,
  asLink,
  isNew,
}: {
  name: string
  onClick?: () => void
  /* The "new" pill rides the name rather than the avatar: it labels the person,
     and on the disc it sat over the picture and read as part of it. */
  isNew?: boolean
  /* Every name in the table is a link in the product; only the one or two with
     a profile built out go anywhere in this prototype. `asLink` gives the rest
     the affordance without the destination, so the table reads as the real one
     rather than as a table where one person is special. It stays a span: a
     button that does nothing is a promise to a screen reader that nothing
     keeps. */
  asLink?: boolean
}) {
  const inner = (
    <>
      <span className="name-text">
        {name}
        <span className="name-chevron" aria-hidden>
          ›
        </span>
      </span>
      {isNew && <span className="new-tag cp-goal-tag is-new">New</span>}
    </>
  )
  if (onClick) {
    return (
      <button type="button" className="name-line name-link-btn" onClick={onClick}>
        {inner}
      </button>
    )
  }
  return <span className={`name-line${asLink ? ' name-line-flat' : ''}`}>{inner}</span>
}

// Standard card help affordance: a "?" glyph that reveals its hint on hover.
// The bubble opens to the LEFT by default (the "?" usually sits at a card's
// right edge); pass side="right" where the glyph sits at the left instead, so
// the bubble doesn't overflow off-screen.
/* The credit, wherever a client's brand is on. It is fixed to the window, so it
   rides over whatever the screen happens to be — the shell, a phone frame, the
   welcome page — rather than belonging to any one of them. */
function PoweredBy() {
  return (
    <span className="powered-by" aria-label="Powered by knomee">
      <span className="powered-by-text">powered by</span>
      {/* No ™ beside it: the wordmark carries its own ® already, and two marks
          on one logo is one too many. */}
      <img className="powered-by-logo" src="./knomee-logo-plum.svg" alt="knomee" />
    </span>
  )
}

function HelpTip({ text, side }: { text: string; side?: 'left' | 'right' }) {
  return (
    <span
      className={`help-tip tt${side === 'right' ? ' help-tip-right' : ''}`}
      data-tip={text}
      tabIndex={0}
      role="img"
      aria-label={text}
    >
      ?
    </span>
  )
}

// Tier metadata shared by the pulse bar and the drill-in filter: focusing a
// tier narrows the "Who you're reaching" half of Actionable Insights to it.
const TIER_META = [
  { key: 'Tier 1' as const, tierId: 'tier1' as const, name: 'Ready Now', range: '70–100 KQ', seg: 'seg-1', dot: 'dot-1' },
  { key: 'Tier 2' as const, tierId: 'tier2' as const, name: 'Considering', range: '40–69 KQ', seg: 'seg-2', dot: 'dot-2' },
  { key: 'Tier 3' as const, tierId: 'tier3' as const, name: 'Nurture', range: '0–39 KQ', seg: 'seg-3', dot: 'dot-3' },
]
type TierKey = (typeof TIER_META)[number]['key']


// The pulse: KQ, the count, and the tier bar. Focusing a tier narrows the
// Actionable Insights card under it to that tier's people and its "why", and
// the table to that tier's group.
function ProspectsMetrics({
  tier,
  onPickTier,
  onClear,
  stats = prospectStats,
}: {
  tier: TierKey | null
  onPickTier: (k: TierKey) => void
  onClear: () => void
  /** Another book's numbers (the adoption demo's few rows); the standing
      book's when not passed. A book where nobody has finished yet has no
      average and no tiers, so it says so rather than showing a 0 — which
      the standing book, always scored, never reaches. */
  stats?: typeof prospectStats
}) {
  const tierBar = useRef<HTMLDivElement>(null)
  const unscored = stats.scored === 0

  return (
    <CollapsibleCard
      className="metrics-card"
      icon={<ChartIcon color="#7639a1" />}
      title="Top Line Metrics"
      hint={<HelpTip side="right" text="Totals, average KQ score, and the tier split." />}
      bodyClassName="metrics-body"
    >
      <div className="metric-tiles">
        {/* KQ leads: it is the number the whole screen ranks on, and the one
            the tier bar beside it is a distribution of. The count follows. */}
        <div className="metric-tile">
          <span className="metric-label">
            AVG KQ SCORE
            <HelpTip
              side="right"
              text="Knomee Quotient — how ready this prospect is to convert, 0–100. It scores readiness, not wealth."
            />
          </span>
          <div className="metric-num">
            <span className={`metric-value metric-value-kq${unscored ? ' is-empty' : ''}`}>
              {unscored ? '–' : Math.round(stats.avgKQ)}
            </span>
          </div>
        </div>
        <div className="metric-tile">
          <span className="metric-label">TOTAL PROSPECTS</span>
          <div className="metric-num"><span className="metric-value">{stats.total}</span></div>
        </div>
        <div className="metric-tile distribution">
          <div className="dist-head">
            <span className="metric-label">TIER DISTRIBUTION</span>
            {tier ? (
              <button className="cmd-clear" type="button" onClick={onClear}>
                Clear Filter ✕
              </button>
            ) : (
              <span className="dist-filter-hint">
                <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d="M2.5 4h11l-4.2 4.8v3.4l-2.6 1.4V8.8L2.5 4Z" strokeLinejoin="round" strokeLinecap="round" />
                </svg>
                Tap a tier to filter
              </span>
            )}
          </div>
          <div className={`dist-bar cmd-dist-bar${unscored ? ' is-empty' : ''}`} ref={tierBar}>
            {unscored && <span className="dist-none">No results yet</span>}
            {/* A tier with nobody in it is left off the bar and its legend. */}
            {TIER_META.filter((m) => stats.byTier[m.tierId] > 0).map((m) => {
              const n = stats.byTier[m.tierId]
              return (
                <button
                  key={m.key}
                  type="button"
                  style={{ flex: n }}
                  className={`seg ${m.seg} tt ${tier === m.key ? 'is-sel' : ''} ${
                    tier && tier !== m.key ? 'is-dim' : ''
                  }`}
                  onClick={() => onPickTier(m.key)}
                  aria-pressed={tier === m.key}
                  data-tip={`${m.key} · ${m.name} · ${n}`}
                >
                  {n}
                </button>
              )
            })}
          </div>
          <TierLegend
            bar={tierBar}
            items={TIER_META.filter((m) => stats.byTier[m.tierId] > 0).map((m) => ({
              key: m.key,
              dot: m.dot,
              name: `${m.key} · ${m.name}`,
              range: m.range,
            }))}
          />
          {stats.byTier.incomplete > 0 && (
            <p className="dist-foot">
              {stats.byTier.incomplete} incomplete profile
              {stats.byTier.incomplete === 1 ? '' : 's'} not shown
            </p>
          )}
        </div>
      </div>
    </CollapsibleCard>
  )
}

// The prospects as a group: how the invitations are doing, and who they reach.
// Each person's reading is the table's; names show only in an opened funnel
// step (who reached it, when, by which link).
function ProspectInsights({
  tier,
  convertedNow,
  convertedEmails,
  rows,
  leakAction,
  onRewriteInvite,
  readyNow,
  nudge,
}: {
  tier: TierKey | null
  convertedNow?: number
  convertedEmails?: ReadonlySet<string>
  /** Another book's rows (the adoption demo's); the standing book's when not passed. */
  rows?: Prospect[]
  leakAction?: ReactNode
  onRewriteInvite?: () => void
  readyNow?: { count: number; showing: boolean; onShow: () => void }
  nudge?: { name: string; sent: boolean; onNudge: () => void }
}) {
  const meta = tier ? TIER_META.find((m) => m.key === tier)! : null
  return (
    <ProspectGroupInsights
      focus={meta && { tierId: meta.tierId, label: `${meta.key} · ${meta.name}` }}
      convertedNow={convertedNow}
      convertedEmails={convertedEmails}
      rows={rows}
      leakAction={leakAction}
      onRewriteInvite={onRewriteInvite}
      readyNow={readyNow}
      nudge={nudge}
    />
  )
}

function ScoreBadge({ tier, value }: { tier: Tier; value: number | null }) {
  if (value === null) return <span className="score-badge empty">–</span>
  return <span className={`score-badge score-${tier}`}>{value}</span>
}

function ClientScoreBadge({ tier, value }: { tier: ClientTier; value: number | null | undefined }) {
  if (value == null) return <span className="score-badge empty">–</span>
  return <span className={`score-badge score-${tier}`}>{value}</span>
}

/* Takes a name and an optional stock URL rather than a whole record, so the
   Clients table can look for a photograph the same way the Prospects table
   does — it was rendering an initial unconditionally, which is why a client
   with a file in public/avatars/ still showed a letter. */
function Avatar({ name, avatar }: { name: string; avatar?: string }) {
  /* A photograph dropped into public/avatars/ wins over whatever the record
     carries; the initial is what is left when neither is there. */
  const [attempt, setAttempt] = useState(0)
  const sources = avatarSources(name, avatar)
  if (attempt >= sources.length) {
    return <span className="avatar avatar-initial">{initial(name)}</span>
  }
  return (
    <img
      className="avatar"
      src={sources[attempt]}
      alt=""
      onError={() => setAttempt((n) => n + 1)}
    />
  )
}

function ProspectRow({
  p,
  onConvert,
  onResend,
  onOpenProfile,
  checked,
  onToggle,
  className,
  renderAction,
}: {
  p: Prospect
  onConvert: (p: Prospect) => void
  onResend: (p: Prospect) => void
  onOpenProfile: (p: Prospect) => void
  checked: boolean
  onToggle: () => void
  /** A class of the caller's on the row (the adoption demo marks a row that
      has just arrived). */
  className?: string
  /** The caller's own Top Action for a row (the adoption demo's Nudge); the
      row's written action wherever it returns nothing. */
  renderAction?: (p: Prospect) => ReactNode
}) {
  const incomplete = p.tier === 'incomplete'
  const rowClass = [incomplete ? 'row-incomplete' : '', className ?? ''].filter(Boolean).join(' ')
  return (
    <tr className={rowClass || undefined}>
      <td className="col-check">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          aria-label={`Select ${p.name}`}
        />
      </td>
      <td className="col-name">
        <div className="name-cell">
          <span className="avatar-wrap">
            <Avatar name={p.name} avatar={p.avatar} />
          </span>
          <div className="name-block">
            <NameLink
              name={p.name}
              asLink
              isNew={p.isNew}
              onClick={p.name === financialId.owner ? () => onOpenProfile(p) : undefined}
            />
            <EmailLine email={p.email} />
          </div>
        </div>
      </td>
      <td className="col-kq">
        <ScoreBadge tier={p.tier} value={p.kq} />
      </td>
      <td className="col-num">{p.intent ?? '–'}</td>
      <td className="col-num">{p.clarity ?? '–'}</td>
      <td className="col-num">{p.receptivity ?? '–'}</td>
      <td className="col-signup">
        <div className="signup-cell">
          {p.signUpLabel ? (
            <span className="signup-invited">
              {p.signUpLabel}
              <br />
              {p.signUp}
            </span>
          ) : (
            p.signUp
          )}
        </div>
      </td>
      <td className="col-action">
        {renderAction?.(p) ?? <TopActionCell text={p.topAction} />}
      </td>
      <td className="col-bolt">
        <button
          className={`bolt-btn ${incomplete ? 'bolt-disabled' : `bolt-${p.tier}`}`}
          type="button"
          title={incomplete ? undefined : 'Convert to client'}
          aria-label={incomplete ? undefined : 'Convert to client'}
          onClick={() => {
            if (!incomplete) onConvert(p)
          }}
        >
          {/* White on every tier; grey when there is nothing to convert. */}
          <LightningIcon color={incomplete ? '#c9c9c9' : '#ffffff'} />
        </button>
      </td>
      <td className="col-dots">
        <RowMenu
          items={[
            { label: 'Resend Invite Link', onClick: () => onResend(p) },
            ...(incomplete ? [] : [{ label: 'Convert to Client', onClick: () => onConvert(p) }]),
            { label: 'View Profile', disabled: true },
          ]}
        />
      </td>
    </tr>
  )
}

// Top Action copy is variable-length. Clamp it to 3 lines with an ellipsis;
// when the text is longer than that, reveal a chevron to expand the cell (and
// its row) to the full text, and collapse it again.
/* Text that keeps to its column: cut with an ellipsis at the column's edge,
   and shown whole on hover in a chip over its own spot (Top Action's way),
   only when it was cut. The tables' emails and headers. */
function Clip({ text, className }: { text: string; className?: string }) {
  return (
    <span
      className={className ? `clip ${className}` : 'clip'}
      onMouseEnter={(e) => {
        const t = e.currentTarget.firstElementChild as HTMLElement | null
        e.currentTarget.classList.toggle('is-clipped', !!t && t.scrollWidth > t.clientWidth)
      }}
    >
      <span className="clip-text">{text}</span>
      <span className="clip-pop" aria-hidden>
        {text}
      </span>
    </span>
  )
}

/* An email that keeps clear of the score beside it. */
function EmailLine({ email }: { email: string }) {
  return <Clip className="email-line" text={email} />
}

/* A row's Top Action once its person was nudged (Resend Invite Link, from
   the insights' banner or the row's menu): the adoption demo's row. */
function NudgedToday() {
  return (
    <span className="nudged-today">
      <NudgedCheck />
      Nudged today
    </span>
  )
}

function TopActionCell({ text }: { text: string }) {
  // Clamp to two lines; on hover, the full text opens in a card that floats
  // over the dashboard (no ellipsis).
  return (
    <div className="top-action">
      <div className="top-action-text">{text}</div>
      <div className="top-action-pop">{text}</div>
    </div>
  )
}


/* The prospects table's header: its columns, at their widths. The empty
   dashboard draws the very same one over nothing, so the two tables line up
   column for column; there, with no one to select or sort, its controls are
   off. */
function ProspectsHead({
  sortDir = null,
  onSort,
  allChecked = false,
  onToggleAll,
}: {
  sortDir?: 'asc' | 'desc' | null
  /** Without it (the empty dashboard) the sort and select-all are off. */
  onSort?: () => void
  allChecked?: boolean
  onToggleAll?: () => void
}) {
  const off = !onSort
  const kqTip = useFloatTip('Knomee Quotient — how ready this prospect is to convert')
  return (
    <thead>
      <tr>
        <th className="col-check">
          <input
            type="checkbox"
            checked={allChecked}
            onChange={() => onToggleAll?.()}
            disabled={off}
            aria-label="Select all prospects"
          />
        </th>
        <th className="col-name">
          <Clip text="Name" />
        </th>
        <th className="col-kq" {...kqTip.host}>
          {kqTip.tip}
          <button
            type="button"
            className="th-sort th-sort-btn"
            onClick={onSort}
            disabled={off}
            aria-label="Sort by KQ score"
          >
            <Clip text="KQ Score" />
            <span className={`th-caret ${sortDir ? 'is-active' : ''} ${sortDir === 'asc' ? 'is-asc' : ''}`}>
              <CaretDown />
            </span>
          </button>
        </th>
        <th className="col-num">
          <Clip text="Intent" />
        </th>
        <th className="col-num">
          <Clip text="Clarity" />
        </th>
        <th className="col-num">
          <Clip text="Receptivity" />
        </th>
        <th className="col-signup">
          <Clip text="Sign Up" />
        </th>
        <th className="col-action">
          <Clip text="Top Action" />
        </th>
        <th className="col-bolt" />
        <th className="col-dots" />
      </tr>
    </thead>
  )
}

function ProspectsTable({
  onConvert,
  onResend,
  onOpenProfile,
  hidden,
  selected,
  onToggle,
  allChecked,
  onToggleAll,
  rows: book = prospects,
  rowClassName,
  renderAction,
  onlyTier,
}: {
  onConvert: (p: Prospect) => void
  onResend: (p: Prospect) => void
  onOpenProfile: (p: Prospect) => void
  /** Prospects converted to clients: they have left this table. */
  hidden?: Set<string>
  selected: Set<string>
  onToggle: (name: string) => void
  allChecked: boolean
  onToggleAll: () => void
  /** Another book to list (the adoption demo's); the standing book's when
      not passed. */
  rows?: Prospect[]
  rowClassName?: (p: Prospect) => string | undefined
  renderAction?: (p: Prospect) => ReactNode
  /** The tier the tier bar is focused on: only its group is listed. */
  onlyTier?: Tier
}) {
  // KQ Score sort. null = book order. 'desc' (caret down): normal tier order,
  // strongest prospect first within each tier. 'asc' (caret up): the whole
  // table flips — tier groups run 3 → 2 → 1 — with each tier still ordered
  // strongest-first; incomplete profiles stay pinned last either way.
  const [sortDir, setSortDir] = useState<'asc' | 'desc' | null>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const toggleGroup = (id: string) =>
    setCollapsed((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const sortRows = (rows: Prospect[]) => {
    if (!sortDir) return rows
    const scored = rows
      .filter((p) => p.kq !== null)
      .sort((a, b) => (b.kq as number) - (a.kq as number))
    const unscored = rows.filter((p) => p.kq === null)
    return [...scored, ...unscored]
  }
  // Scored tiers reverse when the caret points up; incomplete is always last.
  const orderedGroups = (() => {
    const scored = tierGroups.filter((g) => g.id !== 'incomplete')
    const rest = tierGroups.filter((g) => g.id === 'incomplete')
    return [...(sortDir === 'asc' ? [...scored].reverse() : scored), ...rest]
  })()
  return (
    <div className="table-wrap">
      <table className="prospects-table prospects-cols">
        <ProspectsHead
          sortDir={sortDir}
          onSort={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
          allChecked={allChecked}
          onToggleAll={onToggleAll}
        />
        <tbody>
          {orderedGroups.map((group) => {
            if (onlyTier && group.id !== onlyTier) return null
            const rows = book.filter((p) => p.tier === group.id && !hidden?.has(p.email))
            if (rows.length === 0) return null
            const isCollapsed = collapsed.has(group.id)
            return (
              <Fragment key={`g-${group.id}`}>
                <tr
                  className={`group-header group-${group.id} ${isCollapsed ? 'is-collapsed' : ''}`}
                  onClick={() => toggleGroup(group.id)}
                >
                  <td colSpan={10}>
                    <div className="group-header-inner">
                      <button
                        type="button"
                        className="group-toggle"
                        aria-expanded={!isCollapsed}
                        aria-label={isCollapsed ? `Expand ${group.title}` : `Collapse ${group.title}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleGroup(group.id)
                        }}
                      >
                        <ChevronDown />
                      </button>
                      <span>{group.title}</span>
                      <span className="group-count">{rows.length}</span>
                      {group.range && <span className="group-range">{group.range}</span>}
                    </div>
                  </td>
                </tr>
                {!isCollapsed &&
                  sortRows(rows).map((p) => (
                    <ProspectRow
                      p={p}
                      key={p.name}
                      onConvert={onConvert}
                      onResend={onResend}
                      onOpenProfile={onOpenProfile}
                      checked={selected.has(p.name)}
                      onToggle={() => onToggle(p.name)}
                      className={rowClassName?.(p)}
                      renderAction={renderAction}
                    />
                  ))}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Toolbar({
  downloadActive,
  onDownload,
  onInvite,
  className,
  filter,
}: {
  downloadActive: boolean
  onDownload: () => void
  onInvite: () => void
  className?: string
  /** The table is narrowed to one tier: it says which, and clears it. */
  filter?: { label: string; onClear: () => void }
}) {
  return (
    <div className={className ? `toolbar ${className}` : 'toolbar'}>
      <div className="search-box">
        <SearchIcon />
        <input type="text" placeholder="Search name" />
      </div>
      {filter && (
        <span className="toolbar-filter">
          {filter.label} only
          <button className="cmd-clear" type="button" onClick={filter.onClear}>
            Clear Filter ✕
          </button>
        </span>
      )}
      <div className="toolbar-actions">
        <button
          className={`btn btn-download ${downloadActive ? 'active' : ''}`}
          type="button"
          aria-disabled={!downloadActive}
          onClick={() => downloadActive && onDownload()}
        >
          <DownloadIcon /> Download
        </button>
        <button className="btn btn-primary" type="button" onClick={onInvite}>
          <PlusIcon /> Invite
        </button>
      </div>
    </div>
  )
}

function ProspectsScreen({
  onConvert,
  onResend,
  onDownload,
  onInvite,
  onOpenProfile,
  hidden,
  rows,
  stats,
  rowClassName,
  renderAction,
  afterMetrics,
  insights,
  leakAction,
  nudged,
}: {
  hidden?: Set<string>
  onConvert: (p: Prospect) => void
  onResend: (p: Prospect) => void
  onDownload: () => void
  onInvite: () => void
  onOpenProfile: (p: Prospect) => void
  /** Another book, with its own numbers (the adoption demo's, which changes
      step by step). The standing book and its stats when not passed. */
  rows?: Prospect[]
  stats?: typeof prospectStats
  rowClassName?: (p: Prospect) => string | undefined
  /** A row's Top Action of the caller's own, where it returns one. */
  renderAction?: (p: Prospect) => ReactNode
  /** A card of the caller's under Top Line Metrics (the adoption demo's
      Coming up). Nothing there when not passed. */
  afterMetrics?: ReactNode
  /** The Actionable Insights card of the caller's own, in place of the
      standing book's (the adoption demo's book is not that one). The
      standing book's when not passed. */
  insights?: ReactNode
  /** A control at the end of the insights' leak banner (the adoption demo's
      Nudge). Nothing there when not passed. */
  leakAction?: ReactNode
  /** Emails resent to this session: the insights' Nudge banner reads Nudged. */
  nudged?: Set<string>
}) {
  /* Who stopped halfway, for the Nudge banner on top of the insights: the
     standing book's only (the adoption demo nudges in its own story). */
  const stalled = rows
    ? undefined
    : prospects.find((p) => p.tier === 'incomplete' && p.signUpLabel === 'Started' && !hidden?.has(p.email))
  const allNames = (rows ?? prospects).map((p) => p.name)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const toggle = (name: string) =>
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(name)) n.delete(name)
      else n.add(name)
      return n
    })
  const allChecked = selected.size === allNames.length && allNames.length > 0
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(allNames))
  /* The tier bar's focus, held here: it is picked in one card and narrows the
     other. */
  const [tier, setTier] = useState<TierKey | null>(null)
  /* The insights' Rewrite Invite: a warmer invite to share with the link. */
  const [warmer, setWarmer] = useState(false)
  const focused = tier ? TIER_META.find((m) => m.key === tier)! : null
  /* The Ready Now banner: who completed and is ready to meet. Its button
     focuses Tier 1, which narrows the table to them, and brings the table
     into view; pressed again, it shows everyone. Standing book only. */
  const readyCount = (rows ?? prospects).filter((p) => p.tier === 'tier1' && !hidden?.has(p.email)).length
  const showReady = () => {
    const on = tier === 'Tier 1'
    setTier(on ? null : 'Tier 1')
    if (on) return
    window.requestAnimationFrame(() => {
      const bar = document.querySelector<HTMLElement>('.toolbar')
      if (bar) window.scrollTo({ top: bar.getBoundingClientRect().top + window.scrollY - 140, behavior: 'smooth' })
    })
  }
  return (
    <>
      <h1 className="page-title">My Prospects</h1>
      <ProspectsMetrics
        tier={tier}
        onPickTier={(k) => setTier((prev) => (prev === k ? null : k))}
        onClear={() => setTier(null)}
        stats={stats}
      />
      {afterMetrics}
      {insights ?? (
        <ProspectInsights
          tier={tier}
          convertedNow={hidden?.size}
          convertedEmails={hidden}
          rows={rows}
          leakAction={leakAction}
          onRewriteInvite={rows ? undefined : () => setWarmer(true)}
          readyNow={
            !rows && readyCount > 0 ? { count: readyCount, showing: tier === 'Tier 1', onShow: showReady } : undefined
          }
          nudge={
            stalled && {
              name: stalled.name,
              sent: nudged?.has(stalled.email) ?? false,
              onNudge: () => onResend(stalled),
            }
          }
        />
      )}
      <Toolbar
        downloadActive={selected.size > 0}
        onDownload={onDownload}
        onInvite={onInvite}
        filter={focused ? { label: focused.name, onClear: () => setTier(null) } : undefined}
      />
      <ProspectsTable
        onlyTier={focused?.tierId}
        onConvert={onConvert}
        onResend={onResend}
        onOpenProfile={onOpenProfile}
        hidden={hidden}
        selected={selected}
        onToggle={toggle}
        allChecked={allChecked}
        onToggleAll={toggleAll}
        rows={rows}
        rowClassName={rowClassName}
        renderAction={
          renderAction ??
          (nudged?.size ? (p: Prospect) => (nudged.has(p.email) ? <NudgedToday /> : undefined) : undefined)
        }
      />
      {warmer && <WarmerInviteModal onClose={() => setWarmer(false)} />}
    </>
  )
}

/* ── Clients screen (the converted book of business) ── */

// Sentiment shown as a single colored face on a 1–5 scale (matching the
// prospect app's "how do you feel about your money" faces): red frown → amber
// → yellow neutral → lime smile → green grin.
// The client's own mood ramp, the same five faces they tap in the mobile app
// and that ride the check-in band on their profile. Drawn once by the brand
// rather than three times in code.
const SENTIMENT_FACES = [
  { art: moodWorried, label: 'Frustrated' },
  { art: moodUnsure, label: 'Concerned' },
  { art: moodNeutral, label: 'Neutral' },
  { art: moodGood, label: 'Positive' },
  { art: moodGreat, label: 'Delighted' },
]

function SentimentFace({ value, warn }: { value: number | null; warn?: boolean }) {
  if (value === null) return <span className="dash">–</span>
  const rounded = Math.max(1, Math.min(5, Math.round(value)))
  const f = SENTIMENT_FACES[rounded - 1]
  // Caution triangle only flags the two lowest (unhappy) faces.
  const showWarn = warn && rounded <= 2
  return (
    <span className="sentiment-face tt" data-tip={`${f.label} · ${rounded}/5`}>
      <img className="sentiment-art" src={f.art} alt={`Sentiment: ${f.label}`} />
      {showWarn && (
        <span className="sentiment-warn">
          <WarnIcon color="#b91c1c" />
        </span>
      )}
    </span>
  )
}

function ClientRow({
  c,
  checked,
  onToggle,
  onOpenProfile,
  onOpenHousehold,
  onDemote,
}: {
  c: Client
  checked: boolean
  onToggle: () => void
  /** A converted prospect can be sent back to the Prospects table. */
  onDemote?: (c: Client) => void
  onOpenProfile?: (c: Client) => void
  /* The one household with a page of its own. */
  onOpenHousehold?: () => void
}) {
  /* Every row names the family it belongs to, whether or not that family has
     been set up on knomee yet — the household is a fact about the person, not
     about the product. The name goes to the family's page, which is what it
     names; asking for that page is itself a statement that the family exists,
     so the click makes it so. */
  const household = c.household ?? null
  return (
    <tr className={c.isNew ? 'client-new' : undefined}>
      <td className="col-check">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          aria-label={`Select ${c.name}`}
        />
      </td>
      <td className="col-name">
        <div className="name-cell">
          <span className="avatar-wrap">
            <Avatar name={c.name} />
            {household && (
              <span className="household-badge" title={household} aria-label={household}>
                <HouseIcon />
              </span>
            )}
          </span>
          <div className="name-block">
            <NameLink
              name={c.name}
              isNew={c.isNew}
              onClick={
                onOpenProfile && hasProfile(c.name)
                  ? () => onOpenProfile(c)
                  : undefined
              }
            />
            <EmailLine email={c.email} />
          </div>
        </div>
      </td>
      <td className="col-kr">
        <ClientScoreBadge tier={c.tier} value={c.kr} />
      </td>
      <td className="col-household">
        {household ? (
          <button
            type="button"
            className="household-link name-link-btn"
            onClick={onOpenHousehold}
          >
            {household}
          </button>
        ) : (
          <span className="dash">—</span>
        )}
      </td>
      <td className="col-sentiment">
        <SentimentFace value={c.sentiment} warn={c.warn} />
      </td>
      <td className="col-status">
        {c.secondaryStatus ? (
          <div className="status-stack">
            <span className="status-badge status-pending">{c.status}</span>
            <span className="status-badge status-incomplete">{c.secondaryStatus}</span>
          </div>
        ) : (
          <span
            className={`status-badge ${
              c.status === 'pending'
                ? 'status-pending'
                : c.status === 'incomplete'
                  ? 'status-incomplete'
                  : ''
            }`}
          >
            {c.status}
          </span>
        )}
      </td>
      <td className="col-signin">
        {c.lastLabel ? (
          <span className="signup-invited">
            {c.lastLabel}
            <br />
            {c.lastSignIn}
          </span>
        ) : (
          c.lastSignIn
        )}
      </td>
      <td className="col-dots">
        <RowMenu
          items={[
            onOpenProfile && hasProfile(c.name)
              ? { label: 'View Profile', onClick: () => onOpenProfile(c) }
              : { label: 'View Profile', disabled: true },
            ...(onDemote ? [{ label: 'Convert to Prospect', onClick: () => onDemote(c) }] : []),
          ]}
        />
      </td>
    </tr>
  )
}

function ConfidencePie({
  activeSentiment,
  onPick,
}: {
  activeSentiment: number | null
  onPick: (level: number) => void
}) {
  // The design system's pie; the picked mood stays out while it filters.
  return (
    <PieChart
      className="confidence"
      label="Client confidence breakdown"
      picked={activeSentiment != null ? activeSentiment - 1 : null}
      onPick={(i) => onPick(i + 1)}
      slices={confidenceSegments.map((s, i) => ({
        label: s.label,
        value: s.pct,
        color: s.color,
        /* The face itself rather than a chip of its colour: the legend names
           the five moods the table draws, so it draws them too. */
        icon: <img className="pie-face" src={SENTIMENT_FACES[i].art} alt="" />,
      }))}
    />
  )
}

/* A week's share of the book as people: the chart reads in percent, but the
   advisor acts on clients. */
const activeCount = (pct: number, total: number) => Math.round((pct / 100) * total)
const clientsWord = (n: number) => `${n} client${n === 1 ? '' : 's'}`

function ActiveChart({ total }: { total: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const w = 560
  const h = 190
  const padL = 34
  const padR = 12
  const padT = 12
  const padB = 26
  const max = 100
  const n = activeSeries.length
  const x = (i: number) => padL + (i * (w - padL - padR)) / (n - 1)
  const y = (v: number) => padT + (1 - v / max) * (h - padT - padB)
  const pts = activeSeries.map((d, i) => `${x(i)},${y(d.value)}`).join(' ')
  const gridVals = [20, 40, 60, 80, 100]
  return (
    <svg className="active-chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Clients active this week">
      {gridVals.map((g) => (
        <g key={g}>
          <line x1={padL} y1={y(g)} x2={w - padR} y2={y(g)} stroke="#eee" strokeWidth="1" />
          <text x={padL - 8} y={y(g) + 3} textAnchor="end" fontSize="9" fill="#afafaf">{g}%</text>
        </g>
      ))}
      <polyline points={pts} fill="none" stroke="#086375" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {activeSeries.map((d, i) => (
        <circle
          key={i}
          className="active-dot"
          cx={x(i)}
          cy={y(d.value)}
          r={hover === i ? 5 : 3}
          fill="#086375"
        />
      ))}
      {activeSeries.map((d, i) => (
        <text key={`l${i}`} x={x(i)} y={h - 8} textAnchor="middle" fontSize="8.5" fill="#afafaf">{d.week}</text>
      ))}
      {/* generous transparent hit targets */}
      {activeSeries.map((d, i) => (
        <circle
          key={`hit${i}`}
          cx={x(i)}
          cy={y(d.value)}
          r="16"
          fill="transparent"
          style={{ cursor: 'pointer' }}
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover((cur) => (cur === i ? null : cur))}
        />
      ))}
      {hover !== null &&
        (() => {
          const d = activeSeries[hover]
          const tw = 64
          const th = 34
          const cxp = x(hover)
          const tx = Math.max(padL, Math.min(cxp - tw / 2, w - padR - tw))
          // Above the point, or under it where a high week leaves no room.
          const above = y(d.value) - th - 9
          const ty = above >= 2 ? above : y(d.value) + 9
          return (
            <g pointerEvents="none">
              <rect x={tx} y={ty} width={tw} height={th} rx="6" fill="#240446" />
              <text x={tx + tw / 2} y={ty + 15} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">
                {d.value}%
              </text>
              <text x={tx + tw / 2} y={ty + 27} textAnchor="middle" fontSize="9" fontWeight="500" fill="#fff" fillOpacity="0.8">
                {clientsWord(activeCount(d.value, total))}
              </text>
            </g>
          )
        })()}
    </svg>
  )
}

// Small week-over-week delta: an up/down triangle + magnitude, colored by
// direction. `note` (e.g. "this week") makes the weekly cadence explicit.
// `unit` keeps a change in a share from reading as a count ("▼ 6" read as six
// fewer clients); `tip` says what the change is in people.
function Delta({ value, unit = '', note, tip }: { value: number; unit?: string; note?: string; tip?: string }) {
  const up = value >= 0
  return (
    <span
      className={`chart-delta ${up ? 'is-up' : 'is-down'}${tip ? ' tt tt-end' : ''}`}
      data-tip={tip}
      tabIndex={tip ? 0 : undefined}
    >
      {up ? '▲' : '▼'} {Math.abs(value)}
      {unit}
      {note ? <span className="chart-delta-note">{note}</span> : null}
    </span>
  )
}

const CLIENT_TIER_META = [
  { tierId: 'engaged' as const, label: 'Tier 1 · Engaged', name: 'Engaged', range: '70–100 KR', seg: 'seg-c1', dot: 'dot-c1' },
  { tierId: 'attention' as const, label: 'Tier 2 · Attention', name: 'Attention', range: '40–69 KR', seg: 'seg-c2', dot: 'dot-c2' },
  { tierId: 'reconnect' as const, label: 'Tier 3 · Reconnect', name: 'Reconnect', range: '0–39 KR', seg: 'seg-c3', dot: 'dot-c3' },
]

function ClientsMetrics({
  clients,
  filterTier,
  onPickTier,
  sentimentFilter,
  onPickSentiment,
}: {
  clients: Client[]
  filterTier: ClientTier | null
  onPickTier: (t: ClientTier) => void
  sentimentFilter: number | null
  onPickSentiment: (level: number) => void
}) {
  const count = (t: ClientTier) => clients.filter((c) => c.tier === t).length
  const tierBar = useRef<HTMLDivElement>(null)
  const incomplete = count('incomplete')
  const total = clients.length
  // This week against last, in clients as well as in share.
  const activeNow = activeSeries[activeSeries.length - 1]
  const activePrev = activeSeries[activeSeries.length - 2]
  const activeNowN = activeCount(activeNow.value, total)
  const activePrevN = activeCount(activePrev.value, total)
  const activeDiff = activeNowN - activePrevN

  return (
    <CollapsibleCard
      className="metrics-card"
      icon={<ChartIcon />}
      title="Top Line Metrics"
      hint={<HelpTip side="right" text="Totals, average KR score, and the tier split." />}
      bodyClassName="metrics-body"
    >
      <div className="metric-tiles">
        <div className="metric-tile">
          <span className="metric-label">
            AVG KR SCORE
            <HelpTip
              side="right"
              text="Knomee Relationship — the health of this client relationship, 0–100. It scores the relationship, not the portfolio."
            />
          </span>
          <div className="metric-num">
            <span
              className="metric-value metric-value-kr tt"
              data-tip="Average KR across all clients"
            >
              {AVG_KR_SCORE}
            </span>
          </div>
        </div>
        <div className="metric-tile">
          <span className="metric-label">TOTAL CLIENTS</span>
          <div className="metric-num">
            <span className="metric-value tt" data-tip="Clients in your book">{total}</span>
          </div>
        </div>
        <div className="metric-tile distribution">
          <div className="dist-head">
            <span className="metric-label">TIER DISTRIBUTION</span>
            {filterTier ? (
              <button className="cmd-clear" type="button" onClick={() => onPickTier(filterTier)}>
                Clear Filter ✕
              </button>
            ) : (
              <span className="dist-filter-hint">
                <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d="M2.5 4h11l-4.2 4.8v3.4l-2.6 1.4V8.8L2.5 4Z" strokeLinejoin="round" strokeLinecap="round" />
                </svg>
                Tap a tier to filter
              </span>
            )}
          </div>
          <div className="dist-bar cmd-dist-bar" ref={tierBar}>
            {CLIENT_TIER_META.filter((m) => count(m.tierId) > 0).map((m) => {
              const n = count(m.tierId)
              return (
                <button
                  key={m.tierId}
                  type="button"
                  className={`seg ${m.seg} tt ${filterTier === m.tierId ? 'is-sel' : ''} ${
                    filterTier && filterTier !== m.tierId ? 'is-dim' : ''
                  }`}
                  style={{ flex: n }}
                  onClick={() => onPickTier(m.tierId)}
                  aria-pressed={filterTier === m.tierId}
                  data-tip={`${m.label} · ${n}`}
                >
                  {n}
                </button>
              )
            })}
          </div>
          <TierLegend
            bar={tierBar}
            items={CLIENT_TIER_META.filter((m) => count(m.tierId) > 0).map((m) => ({
              key: m.tierId,
              dot: m.dot,
              name: m.label,
              range: m.range,
            }))}
          />
          {incomplete > 0 && (
            <p className="dist-foot">
              {incomplete} incomplete profile{incomplete === 1 ? '' : 's'} not shown
            </p>
          )}
        </div>
      </div>

      <div className="chart-row">
        <div className="chart-card">
          <div className="chart-head">
            <span className="chart-head-l">
              <span className="metric-label">OVERALL CLIENT CONFIDENCE SCORE</span>
              <HelpTip side="right" text="Blended client sentiment, from frustrated to delighted. Measured weekly." />
              {sentimentFilter != null && (
                <button
                  className="cmd-clear"
                  type="button"
                  onClick={() => onPickSentiment(sentimentFilter)}
                >
                  Clear Filter ✕
                </button>
              )}
            </span>
            <span className="chart-head-r">
              <span className="chart-figure">{confidenceScore}</span>
              <Delta value={2} note="this week" />
            </span>
          </div>
          <ConfidencePie activeSentiment={sentimentFilter} onPick={onPickSentiment} />
        </div>
        <div className="chart-card">
          <div className="chart-head">
            <span className="chart-head-l">
              <span className="metric-label">CLIENTS ACTIVE THIS WEEK</span>
              <HelpTip side="right" text="Share of clients logging in each week." />
            </span>
            <span className="chart-head-r">
              <span className="chart-figure">{activeThisWeek}%</span>
              <Delta
                value={activeNow.value - activePrev.value}
                unit="%"
                tip={
                  activeDiff === 0
                    ? `Same number of clients as last week (${activeNowN} of ${total})`
                    : `${Math.abs(activeDiff)} ${activeDiff < 0 ? 'fewer' : 'more'} client${Math.abs(activeDiff) === 1 ? '' : 's'} than last week (${activePrevN} → ${activeNowN} of ${total})`
                }
              />
            </span>
          </div>
          <ActiveChart total={total} />
        </div>
      </div>
    </CollapsibleCard>
  )
}

function ClientInsights({
  clients,
  tier,
  onOpenProfile,
}: {
  clients: Client[]
  /** The tier bar's focus, from the Top Line Metrics card above. */
  tier: ClientTier | null
  onOpenProfile: (c: Client) => void
}) {
  const { reach, talk, insights } = useMemo(() => clientReadings(clients), [clients])
  const meta = CLIENT_TIER_META.find((m) => m.tierId === tier)
  return (
    <ActionableInsights
      tone="client"
      icon={<BoltIcon />}
      hint="Who you’re serving, who to talk to this week, and the reasoning behind it."
      reach={{
        label: 'Who you’re serving',
        tip: 'Purpose × Posture crossed with Vision × Readiness, read from each client’s own answers.',
        chips: reach,
      }}
      noun="clients"
      scoreLabel="KR"
      talk={(meta ? talk.filter((t) => t.tierId === meta.tierId) : talk).map((t) => ({ ...t, score: t.kr }))}
      focus={meta ? { label: meta.label, name: meta.name } : null}
      insights={insights}
      tierInsight={meta ? insights.find((i) => i.tier === meta.tierId) : undefined}
      empty="None flagged in this tier this week — keep up the regular check-ins."
      explain={segmentTip}
      opens={hasProfile}
      onOpen={(name) => {
        const c = clients.find((x) => x.name === name)
        if (c) onOpenProfile(c)
      }}
    />
  )
}

function ClientsScreen({
  clients,
  onDownload,
  onInvite,
  onOpenProfile,
  onOpenHousehold,
  onDemote,
}: {
  clients: Client[]
  /** Whose rows can go back to being prospects, and how. */
  onDemote?: { can: (c: Client) => boolean; go: (c: Client) => void }
  onDownload: () => void
  onInvite: () => void
  onOpenProfile: (c: Client) => void
  onOpenHousehold: () => void
}) {
  const krTip = useFloatTip('Knomee Relationship — the health of this client relationship')
  const allNames = clients.map((c) => c.name)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const toggle = (name: string) =>
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(name)) n.delete(name)
      else n.add(name)
      return n
    })
  const allChecked = selected.size === allNames.length && allNames.length > 0
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(allNames))
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const toggleGroup = (id: string) =>
    setCollapsed((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const [tierFilter, setTierFilter] = useState<ClientTier | null>(null)
  const pickTier = (t: ClientTier) => setTierFilter((prev) => (prev === t ? null : t))
  // Clicking a confidence-pie sector filters the table to that sentiment.
  const [sentimentFilter, setSentimentFilter] = useState<number | null>(null)
  const pickSentiment = (level: number) =>
    setSentimentFilter((prev) => (prev === level ? null : level))
  // Column sort: KR (prospect-style — flips the tier order on ascending) or
  // Household (alphabetical within each tier). Only one is active at a time.
  const [sort, setSort] = useState<{ col: 'kr' | 'household' | null; dir: 'asc' | 'desc' }>({
    col: null,
    dir: 'desc',
  })
  const clickSort = (col: 'kr' | 'household') =>
    setSort((s) =>
      s.col === col
        ? { col, dir: s.dir === 'asc' ? 'desc' : 'asc' }
        : { col, dir: col === 'household' ? 'asc' : 'desc' },
    )
  // Scored tiers flip when KR is sorted ascending; incomplete stays last.
  const krFlip = sort.col === 'kr' && sort.dir === 'asc'
  const orderedGroups = (() => {
    const scored = clientTierGroups.filter((g) => g.id !== 'incomplete')
    const rest = clientTierGroups.filter((g) => g.id === 'incomplete')
    return [...(krFlip ? [...scored].reverse() : scored), ...rest]
  })()
  const orderRows = (rows: Client[], groupId: ClientTier): Client[] => {
    // The incomplete group keeps pending below the started-but-unfinished rows.
    if (groupId === 'incomplete') {
      return [...rows.filter((c) => c.status !== 'pending'), ...rows.filter((c) => c.status === 'pending')]
    }
    if (sort.col === 'kr') {
      return [...rows].sort((a, b) => (b.kr ?? 0) - (a.kr ?? 0))
    }
    if (sort.col === 'household') {
      const withH = rows
        .filter((c) => c.household)
        .sort((a, b) => {
          const cmp = (a.household as string).localeCompare(b.household as string)
          return sort.dir === 'asc' ? cmp : -cmp
        })
      const noH = rows.filter((c) => !c.household)
      return [...withH, ...noH]
    }
    return rows
  }
  return (
    <>
      <h1 className="page-title">My Clients</h1>
      <ClientsMetrics
        clients={clients}
        filterTier={tierFilter}
        onPickTier={pickTier}
        sentimentFilter={sentimentFilter}
        onPickSentiment={pickSentiment}
      />
      <ClientInsights clients={clients} tier={tierFilter} onOpenProfile={onOpenProfile} />
      <Toolbar
        className="toolbar-clients"
        downloadActive={selected.size > 0}
        onDownload={onDownload}
        onInvite={onInvite}
      />
      <div className="table-wrap">
        <table className="prospects-table clients-table">
          <thead>
            <tr>
              <th className="col-check">
                <input
                  type="checkbox"
                  checked={allChecked}
                  onChange={toggleAll}
                  aria-label="Select all clients"
                />
              </th>
              <th className="col-name">
                <Clip text="Name" />
              </th>
              <th className="col-kr" {...krTip.host}>
                {krTip.tip}
                <button
                  type="button"
                  className="th-sort th-sort-btn"
                  onClick={() => clickSort('kr')}
                  aria-label="Sort by KR score"
                >
                  <Clip text="KR Score" />
                  <span
                    className={`th-caret ${sort.col === 'kr' ? 'is-active' : ''} ${
                      sort.col === 'kr' && sort.dir === 'asc' ? 'is-asc' : ''
                    }`}
                  >
                    <CaretDown />
                  </span>
                </button>
              </th>
              <th className="col-household">
                <button
                  type="button"
                  className="th-sort th-sort-btn"
                  onClick={() => clickSort('household')}
                  aria-label="Sort by household"
                >
                  <Clip text="Household" />
                  <span
                    className={`th-caret ${sort.col === 'household' ? 'is-active' : ''} ${
                      sort.col === 'household' && sort.dir === 'asc' ? 'is-asc' : ''
                    }`}
                  >
                    <CaretDown />
                  </span>
                </button>
              </th>
              <th className="col-sentiment">
                <Clip text="Sentiment" />
              </th>
              <th className="col-status">
                <Clip text="Status" />
              </th>
              <th className="col-signin">
                <Clip text="Last Sign In" />
              </th>
              <th className="col-dots" />
            </tr>
          </thead>
          <tbody>
            {orderedGroups.map((group) => {
              if (tierFilter && group.id !== tierFilter) return null
              const rows = clients.filter(
                (c) =>
                  c.tier === group.id &&
                  (sentimentFilter == null ||
                    (c.sentiment != null && Math.round(c.sentiment) === sentimentFilter)),
              )
              if (rows.length === 0) return null
              const orderedRows = orderRows(rows, group.id)
              const isCollapsed = collapsed.has(group.id)
              return (
                <Fragment key={`cg-${group.id}`}>
                  <tr
                    className={`group-header client-group-${group.id} ${isCollapsed ? 'is-collapsed' : ''}`}
                    onClick={() => toggleGroup(group.id)}
                  >
                    <td colSpan={8}>
                      <div className="group-header-inner">
                        <button
                          type="button"
                          className="group-toggle"
                          aria-expanded={!isCollapsed}
                          aria-label={isCollapsed ? `Expand ${group.title}` : `Collapse ${group.title}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleGroup(group.id)
                          }}
                        >
                          <ChevronDown />
                        </button>
                        <span>{group.title}</span>
                        <span className="group-count">{rows.length}</span>
                        {group.range && <span className="group-range">{group.range}</span>}
                      </div>
                    </td>
                  </tr>
                  {!isCollapsed &&
                    orderedRows.map((c) => (
                      <ClientRow
                        c={c}
                        key={c.name}
                        checked={selected.has(c.name)}
                        onToggle={() => toggle(c.name)}
                        onOpenProfile={onOpenProfile}
                        onOpenHousehold={onOpenHousehold}
                        onDemote={onDemote?.can(c) ? onDemote.go : undefined}
                      />
                    ))}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}


/* ── 2. Clusters: who shows up, crossed with who converts ── */

// One clustered row: share of the real respondent population (scored / model
// total) crossed with the segment's conversion. The respondent count and
// converted count ride on hover so the bars can run full-width.
function ClusterRow({
  s,
  maxShare,
  total,
  onOpen,
}: {
  s: ClusterSeg
  maxShare: number
  total: number
  onOpen: () => void
}) {
  const share = total ? Math.round((s.scored / total) * 100) : 0
  const conv = s.scored ? Math.round((s.clients / s.scored) * 100) : 0
  return (
    <button
      className="niche-row niche-row-btn"
      type="button"
      onClick={onOpen}
      title={`${s.scored.toLocaleString()} respondents · ${s.clients.toLocaleString()} converted`}
    >
      <span className="niche-name">
        {s.name}
        <span className="niche-open" aria-hidden>
          ⓘ
        </span>
      </span>
      <span className="niche-bars">
        <span className="niche-bar-line">
          <i className="niche-bar-lbl">Share</i>
          <span className="niche-track">
            <span className="niche-fill share" style={{ width: `${(share / maxShare) * 100}%` }} />
          </span>
          <b className="niche-val">{share}%</b>
        </span>
        <span className="niche-bar-line">
          <i className="niche-bar-lbl">Converts</i>
          <span className="niche-track">
            <span className="niche-fill conv" style={{ width: `${conv}%` }} />
          </span>
          <b className="niche-val">{conv}%</b>
        </span>
      </span>
    </button>
  )
}

type ClusterKey = (typeof CLUSTER_KEYS)[number]

// Plain-language "how a prospect lands here" per model, kept deliberately
// jargon-free. A/B classify from concrete answer options; C/D from scores/flags.
// Short, glanceable explainer content per model: the questions it reads (with
// the Adventure each belongs to) and a one-line "how it's scored". Model D's
// scored line is filled per-tag from the rule.
type ExplainQ = { q: string; adv: string }
const EXPLAIN: Record<ClusterKey, { questions: ExplainQ[]; scored: string }> = {
  A: {
    questions: [
      { q: '“My ideal life includes…” (40 options)', adv: 'Future You' },
      { q: 'Where attention should shift', adv: 'Financial Joy' },
      { q: '“Future You” is doing', adv: 'Future You' },
    ],
    scored: 'Every ideal-life pick maps to one life area. Whichever area they lean toward most (allowing for its size) wins.',
  },
  B: {
    questions: [
      { q: '“I want money to help me with…” (pick 3)', adv: 'Financial Joy' },
      { q: 'Confidence questions', adv: 'Confidence' },
    ],
    scored: 'Their top money reasons sort into five families; the standout one names it. Confidence sets the posture.',
  },
  C: {
    questions: [
      { q: 'Vision clarity, ideal-life breadth, horizon', adv: 'Future You' },
      { q: 'Thought → steps → action, timeframe', adv: 'Goals' },
    ],
    scored: 'Two scores — how clear the vision is, how ready they are — each split at the middle of your book.',
  },
  D: {
    questions: [{ q: 'Confidence, vision & readiness answers', adv: 'Confidence · Future You · Goals' }],
    scored: '', // filled from the per-tag rule below
  },
}

// A worked example per category: for each question the model reads, what a
// respondent in this segment actually picked. The picks are drawn from the real
// Adventure option vocabulary and align index-for-index with EXPLAIN[key].questions.
const SEGMENT_PICKS: Record<ClusterKey, Record<string, string[]>> = {
  A: {
    'People & Generations': ['Family, Friends, Grandchildren', 'More focus on Family & relationships', 'Spending time with loved ones'],
    'Home & Table': ['Staying home, Cooking, Pets, Garden', 'More focus on Home & comfort', 'Relaxing at home'],
    'Health & Activity': ['Outdoors, Health, Sports, Fitness', 'More focus on Health & wellness', 'Staying active'],
    'Culture & Creativity': ['Creative pursuits, Music, Art, Theater', 'More focus on Hobbies & interests', 'On a creative pursuit'],
    'Work & Enterprise': ['Building a business, Meaningful work', 'More focus on Work & career', 'Working on something that matters'],
    'Contribution': ['Philanthropic giving, Volunteering', 'More focus on Community & giving', 'Helping others'],
    'Travel & Exploration': ['International travel, Domestic travel', 'More focus on Travel & adventure', 'Traveling'],
    'Place & Setting': ['House, Country, Mountain, Ocean, Lake', 'Same focus across areas', 'Settled in the right place'],
  },
  B: {
    Liberator: ['Choice / Freedom at rank 1', 'Confident — “I can achieve my goals” (4–5/5)'],
    Experiencer: ['Enjoying the moment, Comfort', 'Assured — comfortable spending on what brings joy'],
    Protector: ['Security, Supporting my family', 'Uneasy — some regret / second-guessing money moves'],
    Contributor: ['Supporting my family, Giving back', 'Steady — values an advisor’s guidance'],
    Achiever: ['Status', 'Driven — confident but competitive about progress'],
  },
  C: {
    'Vivid but Stuck': ['Vision clarity 4–5/5, broad ideal-life picks', '“Thought about it, but no plans yet”'],
    'Ready to Build': ['Vision clarity 4–5/5, clear horizon', '“I know what to do and I’ve started”'],
    'Not Yet Looking': ['Vision clarity 1–2/5, few ideal-life picks', '“Not something I’m thinking about”'],
    'Moving Without a Map': ['Vision clarity 1–2/5', '“I’ve already made changes” — acting without a clear vision'],
  },
  D: {
    'Advisor-Receptive': ['Says an advisor improves their confidence (4–5/5) and wants guidance'],
    'Deferred Joy': ['Wants MORE attention on wellbeing but scores low on spending for joy'],
    'Vision-Action Gap': ['Vivid future vision (4–5/5) but readiness still at “thinking about it”'],
    'Confidence Gap': ['Clear goals but a low overall confidence band (<14/25)'],
    'Vision Fog': ['Vision clarity 1/5 with very few ideal-life elements chosen'],
    'Decision Fatigue': ['Second-guesses money moves; many concerns, few next steps'],
    'Self-Directed': ['Chose to pursue the goal without advisor support'],
    'Horizon Mismatch': ['Goal timeframe far shorter than their stated planning horizon'],
    'Planning Aversion': ['High concern about running out of money, no plan started'],
    'Permission Gap': ['Wants to enjoy money but feels they “shouldn’t” spend it'],
    'Solo Future': ['Pictures the future alone despite a family-oriented goal'],
  },
}

// The intuitive explainer that opens when a category row is clicked: what the
// label means, how a prospect ends up in it, and how to talk to them.
function SegmentExplainer({
  modelKey,
  seg,
  onClose,
}: {
  modelKey: ClusterKey
  seg: ClusterSeg
  onClose: () => void
}) {
  const def = segModels[modelKey].segments.find((d) => d.name === seg.name)
  const ex = EXPLAIN[modelKey]
  // Model D classifies by explicit per-tag rules; use the one for this tag as
  // the plain "how it's scored" line.
  const rule = segMethod[modelKey].rules?.find((r) => r[0] === seg.name)
  const scored = rule ? `Flagged when: ${rule[1]}` : ex.scored
  const share = Math.round((seg.scored / modelClusters[modelKey].n) * 100)
  const conv = seg.scored ? Math.round((seg.clients / seg.scored) * 100) : 0
  const bandStyle = useViewportBand(true)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  // Lock the page behind the modal so it can't scroll out from under the fixed
  // overlay (which showed un-dimmed gaps during momentum scroll).
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const prevH = html.style.overflow
    const prevB = body.style.overflow
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    return () => {
      html.style.overflow = prevH
      body.style.overflow = prevB
    }
  }, [])
  // Portal to <body> so no transformed ancestor (the analytics card subtree)
  // can trap the fixed-positioned backdrop and let it drift with scroll.
  return createPortal(
    <div className="modal-backdrop" style={bandStyle} onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal explain-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{seg.name}</h2>
          <button className="modal-close" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body explain-body">
          <div className="explain-sub">{modelClusters[modelKey].name}</div>

          <section className="ex-sec">
            <h3 className="ex-h">What it means</h3>
            <p className="ex-text">{def?.blurb ?? seg.name}</p>
          </section>

          <section className="ex-sec">
            <h3 className="ex-h">Questions used</h3>
            <ul className="ex-q">
              {ex.questions.map((qq, i) => {
                const picked = SEGMENT_PICKS[modelKey]?.[seg.name]?.[i]
                return (
                  <li key={qq.q}>
                    <div className="ex-q-top">
                      <span className="ex-q-name">{qq.q}</span>
                      <span className="ex-q-adv">{qq.adv}</span>
                    </div>
                    {picked && (
                      <div className="ex-q-pick">
                        <span className="ex-q-pick-lbl">Picked</span>
                        {picked}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="ex-sec">
            <h3 className="ex-h">How it’s scored</h3>
            <p className="ex-text">{scored}</p>
          </section>

          <div className="explain-stats">
            <div className="explain-stat">
              <b>{seg.scored}</b>
              <span>respondents</span>
            </div>
            <div className="explain-stat">
              <b>{share}%</b>
              <span>of group</span>
            </div>
            <div className="explain-stat">
              <b>{conv}%</b>
              <span>convert</span>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

// The clustering lens for section 2: one switcher over the four Segmentation
// models, re-partitioning the same 40 scored prospects each time. This is the
// "who your prospects are = what your prospects want" view — the labels come
// straight from the Segmentation page, scored here by conversion.
function ProspectClusters() {
  const [key, setKey] = useState<(typeof CLUSTER_KEYS)[number]>('A')
  const model = modelClusters[key]
  const segs = [...model.segs].sort((a, b) => b.scored - a.scored)
  const maxShare = Math.max(...segs.map((s) => Math.round((s.scored / model.n) * 100)))
  const [openSeg, setOpenSeg] = useState<ClusterSeg | null>(null)
  const ind = useSlideIndicator(key)
  return (
    <>
      <nav className="cluster-switch slide-nav" role="tablist" aria-label="Clustering model" ref={ind.ref}>
        {ind.box && (
          <span
            className="slide-ind slide-ind-round"
            style={{
              transform: `translate(${ind.box.left}px, ${ind.box.top}px)`,
              width: ind.box.width,
              height: ind.box.height,
            }}
          />
        )}
        {CLUSTER_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={k === key}
            data-active={k === key}
            className={`cluster-switch-btn ${k === key ? 'is-on' : ''}`}
            onClick={() => setKey(k)}
          >
            <span className="cluster-switch-k">{k}</span>
            {modelClusters[k].name}
          </button>
        ))}
      </nav>

      <p className="cluster-spine" title={`n = ${model.n.toLocaleString()} respondents`}>
        {model.spine}
      </p>

      <div className="niche-list">
        {segs.map((s) => (
          <ClusterRow
            key={s.name}
            s={s}
            maxShare={maxShare}
            total={model.n}
            onOpen={() => setOpenSeg(s)}
          />
        ))}
      </div>

      <div className="niche-callout">
        <BoltIcon color="var(--k-grape)" />
        <div>{model.lead}</div>
      </div>

      {openSeg && (
        <SegmentExplainer modelKey={key} seg={openSeg} onClose={() => setOpenSeg(null)} />
      )}
    </>
  )
}

/* ── Admin (manager) view ───────────────────────────────────────────────
   The advisor screens answer "which of my prospects should I call?". This one
   answers a manager's question over 100 advisors: who is actually using
   Knomee, and who is turning it into clients. Same fabricated-sample spirit as
   the rest of the demo; every number rolls up from src/data/admin.ts. */

function AdminScreen() {
  const s = adminSummary
  const maxAdopt = adoptionStages[0].count
  const maxBucket = Math.max(...convDistribution.map((b) => b.count))
  const leaders = advisors // already sorted by clients desc in the data
  const rate = (c: number, comp: number) => (comp ? Math.round((c / comp) * 100) : 0)
  return (
    <>
      <h1 className="page-title">Practice Group — Admin</h1>

      {/* Adoption + production at a glance */}
      <section className="card analytics-card">
        <header className="card-head">
          <div className="card-title">
            <TargetIcon />
            <span>Are Your Advisors Using Knomee?</span>
            <HelpTip side="right" text="Adoption first (are they using it), then production (is it working)." />
          </div>
        </header>
        <div className="analytics-body">
          <div className="impact-grid">
            <div className="impact-card">
              <div className="analytics-lbl">Active This Month</div>
              <div className="impact-num">{s.active30}</div>
              <div className="impact-compare">of {s.seats} seats · {Math.round((s.active30 / s.seats) * 100)}%</div>
              <div className="impact-detail">Opened Knomee in the last 30 days</div>
            </div>
            <div className="impact-card">
              <div className="analytics-lbl">Producing Clients</div>
              <div className="impact-num">{s.producing}</div>
              <div className="impact-compare">of {s.activated} activated · {Math.round((s.producing / s.activated) * 100)}%</div>
              <div className="impact-detail good">Converted at least one client</div>
            </div>
            <div className="impact-card">
              <div className="analytics-lbl">Clients Converted</div>
              <div className="impact-num">{s.clients}</div>
              <div className="impact-compare">from {s.completed.toLocaleString()} completed Adventures</div>
              <div className="impact-detail good">{s.convRate}% group conversion rate</div>
            </div>
            <div className="impact-card">
              <div className="analytics-lbl">Prospects Invited</div>
              <div className="impact-num">{s.invited.toLocaleString()}</div>
              <div className="impact-compare">across {s.activated} activated advisors</div>
              <div className="impact-detail">{Math.round(s.invited / s.activated)} avg per active advisor</div>
            </div>
          </div>
        </div>
      </section>

      {/* Adoption funnel — where advisors, not prospects, fall out */}
      <section className="card analytics-card">
        <header className="card-head">
          <div className="card-title">
            <FunnelIcon />
            <span>Advisor Adoption Funnel</span>
            <HelpTip side="right" text="Where advisors drop out of using the product at all." />
          </div>
        </header>
        <div className="analytics-body">
          <div className="adopt-list">
            {adoptionStages.map((st) => (
              <div className="adopt-row" key={st.stage}>
                <span className="adopt-stage">
                  {st.stage}
                  <i className="adopt-note">{st.note}</i>
                </span>
                <span className="adopt-track">
                  <span
                    className="adopt-fill"
                    style={{ width: `${(st.count / maxAdopt) * 100}%` }}
                  />
                </span>
                <b className="adopt-val">{st.count}</b>
                <i className="adopt-pct">{Math.round((st.count / maxAdopt) * 100)}%</i>
              </div>
            ))}
          </div>
          {unactivated.length > 0 && (
            <div className="niche-callout">
              <WarnIcon />
              <div>
                <b>{unactivated.length} advisors have never invited a prospect.</b> They hold seats but
                have not activated — the fastest adoption win in the group.
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Conversion spread across advisors */}
      <section className="card analytics-card">
        <header className="card-head">
          <div className="card-title">
            <TierBarsIcon />
            <span>How Conversion Is Spread</span>
            <HelpTip side="right" text="The spread across advisors is the story, not the average." />
          </div>
        </header>
        <div className="analytics-body">
          <div className="conv-dist">
            {convDistribution.map((b) => (
              <div className="conv-col" key={b.label}>
                <span className="conv-count">{b.count}</span>
                <span className="conv-bar-wrap">
                  <span
                    className="conv-bar"
                    style={{ height: `${maxBucket ? (b.count / maxBucket) * 100 : 0}%` }}
                  />
                </span>
                <span className="conv-lbl">{b.label}</span>
              </div>
            ))}
          </div>
          <p className="analytics-note">
            Each bar is a count of advisors, bucketed by their own conversion rate (clients ÷ completed
            Adventures). Advisors with no completed Adventures yet are not placed.
          </p>
        </div>
      </section>

      {/* Leaderboard */}
      <section className="card analytics-card">
        <header className="card-head">
          <div className="card-title">
            <ChartIcon />
            <span>Advisor Leaderboard</span>
            <HelpTip side="right" text="All 100 advisors, ranked by clients converted." />
          </div>
        </header>
        <div className="analytics-body">
          <div className="table-wrap admin-table-wrap">
            <table className="prospects-table admin-table">
              <thead>
                <tr>
                  <th>Advisor</th>
                  <th>Region</th>
                  <th className="num">Invited</th>
                  <th className="num">Completed</th>
                  <th className="num">Clients</th>
                  <th className="num">Conv.</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {leaders.map((a, i) => (
                  <tr key={a.name}>
                    <td>
                      <span className="admin-rank">{i + 1}</span>
                      {a.name}
                    </td>
                    <td className="admin-muted">{a.region}</td>
                    <td className="num">{a.invited}</td>
                    <td className="num">{a.completed}</td>
                    <td className="num"><b>{a.clients}</b></td>
                    <td className="num">{rate(a.clients, a.completed)}%</td>
                    <td>
                      <span className={`admin-badge ${a.active ? 'on' : 'off'}`}>
                        {a.active ? 'Active' : `Idle ${a.daysSinceActive}d`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  )
}

function AttributionCard({
  label,
  rows,
}: {
  label: string
  rows: { value: string; scored: number; clients: number }[]
}) {
  const ranked = [...rows].sort((a, b) => b.clients - a.clients)
  const max = Math.max(...ranked.map((r) => r.clients), 1)
  return (
    <div className="utm-card">
      <div className="utm-card-title">{label}</div>
      <div className="attr-head">
        <span>Source</span>
        <span>Clients</span>
        <span>Conv.</span>
      </div>
      <ul className="utm-list">
        {ranked.map((r) => (
          <li key={r.value}>
            <span className="utm-value">{r.value}</span>
            <span className="utm-track">
              <span className="utm-fill" style={{ width: `${(r.clients / max) * 100}%` }} />
            </span>
            <span className="utm-count">{r.clients}</span>
            <span className="attr-conv">
              {Math.round((r.clients / r.scored) * 100)}%
              <i className="attr-n">n={r.scored}</i>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function KQGauge({ value }: { value: number }) {
  return (
    <div className="kq-gauge">
      <div className="kq-track">
        <span className="kq-dot" style={{ left: `${value}%` }} />
      </div>
      <div className="kq-axis">
        <span>0</span>
        <span>Nurture</span>
        <span>Considering</span>
        <span>Ready</span>
        <span>100</span>
      </div>
    </div>
  )
}

function TierSector() {
  return (
    <>
      <div className="sector-bar">
        {byTier.map((t) => (
          <span
            key={t.tier}
            className={`sector-seg ${t.pct < 6 ? 'sector-seg-narrow' : ''}`}
            style={{ flex: t.pct, background: t.color }}
          >
            <span className="sector-lbl">{t.count}</span>
          </span>
        ))}
      </div>
      <div className="sector-legend">
        {byTier.map((t) => (
          <span key={t.tier}>
            <i className="swatch" style={{ background: t.color }} />
            {t.name} · {t.count} · {Math.round(t.pct)}%
          </span>
        ))}
      </div>
    </>
  )
}

function FunnelRow({ name, cfg, recommended }: { name: string; cfg: Experiment['cfg']; recommended?: boolean }) {
  // Track hover by index: buildFunnel rebuilds segment objects each render, so
  // object identity would never match after a state update.
  const [hover, setHover] = useState<number | null>(null)
  const { segments, complete } = buildFunnel(cfg)
  return (
    <div className="fm-row">
      <div className="fm-row-head">
        <span className="fm-row-name">{name}</span>
        {recommended && <span className="fconfig-pill">Recommended</span>}
        <span className="fm-row-complete">
          <b>{complete}%</b> complete
        </span>
      </div>
      <div className="ob-bar">
        {segments.map((s, i) => (
          <div
            key={`${s.stage}-${i}`}
            className={`ob-seg ${s.gate ? 'gate' : ''} ${s.completed ? 'done' : ''}`}
            style={{ flex: s.pct, background: s.gate ? undefined : s.color, color: s.ink }}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover((h) => (h === i ? null : h))}
          >
            {s.pct >= 5 && <span className="ob-pct">{s.pct}%</span>}
            {hover === i && (
              <div className="ob-tip">
                <b>{s.count}</b> {s.count === 1 ? 'person' : 'people'}{' '}
                {s.completed
                  ? 'completed onboarding'
                  : s.gate
                    ? 'dropped at the sign-up gate'
                    : 'dropped off here'}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="ob-labels">
        {segments.map((s, i) => (
          <span key={`${s.stage}-l-${i}`} style={{ flex: s.pct }}>
            {s.stage}
          </span>
        ))}
      </div>
    </div>
  )
}

const FUNNEL_LEGEND = (
  <div className="fm-legend">
    <span>
      <i className="swatch" style={{ background: '#8a52bf' }} />
      Adventure drop-off
    </span>
    <span>
      <i className="swatch fm-hatch" />
      Sign-up gate
    </span>
    <span>
      <i className="swatch" style={{ background: '#d8c5ec' }} />
      Welcome
    </span>
    <span>
      <i className="swatch" style={{ background: '#3dbdaa' }} />
      Completed
    </span>
  </div>
)

type FunnelSplit = 'all' | 'source'

const SPLITS: { key: FunnelSplit; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'source', label: 'By utm_source' },
]

function SegmentBar({ s, max }: { s: Segment; max: number }) {
  const completion = Math.round((s.completed / s.invited) * 100)
  const conv = Math.round((s.clients / s.scored) * 100)
  return (
    <div className="seg-row">
      <span className="seg-row-name">{s.name}</span>
      <span className="seg-row-track" style={{ width: `${(s.invited / max) * 100}%` }}>
        <span className="seg-row-fill" style={{ width: `${completion}%` }}>
          <b>{completion}%</b>
        </span>
      </span>
      <span className="seg-row-meta">
        <b>{s.completed}</b>/{s.invited} completed · <b>{s.clients}</b> clients ·{' '}
        <span className="seg-row-conv">{conv}% conv</span> <i className="attr-n">n={s.scored}</i>
      </span>
    </div>
  )
}

function SegmentedFunnel() {
  const [split, setSplit] = useState<FunnelSplit>('all')
  const segments = split === 'source' ? bySource : []
  const max = Math.max(...segments.map((s) => s.invited), 1)
  return (
    <div className="funnel-seg-block">
      <div className="seg-controls">
        <span className="seg-controls-lbl">Split by</span>
        {SPLITS.map((s) => (
          <button
            key={s.key}
            type="button"
            className={`seg-chip ${split === s.key ? 'on' : ''}`}
            aria-pressed={split === s.key}
            onClick={() => setSplit(s.key)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {split === 'all' ? (
        <>
          <FunnelRow name="All prospects · current configuration" cfg={{ welcome: true, gate: 'late' }} />
          {FUNNEL_LEGEND}
          <p className="seg-warn">
            This aggregate view averages every channel together — it cannot tell a high-volume,
            low-completion channel from a low-volume, high-completion one. Split by source to see them.
          </p>
        </>
      ) : (
        <div className="seg-rows">
          {segments.map((s) => (
            <SegmentBar key={s.name} s={s} max={max} />
          ))}
        </div>
      )}

      <div className="drop-readings">
        {dropReadings.map((d) => (
          <div className="drop-reading" key={d.where}>
            <span className="drop-where">{d.where}</span>
            <ChevronRight />
            <span className="drop-what">{d.reading}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ExperimentTable() {
  // A Set rather than a single key: configurations are meant to be read against
  // each other, so any number of drop-off bars can be open at once.
  const [open, setOpen] = useState<Set<string>>(new Set(['won-late']))
  const toggle = (key: string) =>
    setOpen((s) => {
      const n = new Set(s)
      if (n.has(key)) n.delete(key)
      else n.add(key)
      return n
    })
  const allOpen = open.size === experiments.length
  return (
    <div className="exp-block">
      <div className="exp-toolbar">
        <span className="exp-count">
          {open.size === 0
            ? 'Open a configuration to see its drop-off'
            : `${open.size} of ${experiments.length} open${open.size > 1 ? ' — bars share one scale, so segments compare directly' : ''}`}
        </span>
        <button
          type="button"
          className="exp-all"
          onClick={() =>
            setOpen(allOpen ? new Set() : new Set(experiments.map((e) => e.key)))
          }
        >
          {allOpen ? 'Collapse All' : 'Compare All'}
        </button>
      </div>
      <div className="exp-table">
        <div className="exp-head">
          <span>Configuration</span>
          <span>Sign-ups</span>
          <span>Completion</span>
          <span>Conversion</span>
          <span />
        </div>
        {experiments.map((e) => {
          const { complete } = buildFunnel(e.cfg)
          const thin = e.signUps < MIN_SAMPLE
          const conv = Math.round((e.clients / e.signUps) * 100)
          const isOpen = open.has(e.key)
          return (
            <div className="exp-row-wrap" key={e.key}>
              <button
                type="button"
                className={`exp-row ${isOpen ? 'open' : ''} ${thin ? 'thin' : ''}`}
                aria-expanded={isOpen}
                onClick={() => toggle(e.key)}
              >
                <span className="exp-name">
                  {e.name}
                  {e.recommended && <span className="fconfig-pill">Recommended</span>}
                </span>
                <span>{e.signUps}</span>
                {thin ? (
                  <span className="exp-thin">not enough data</span>
                ) : (
                  <span>{complete}%</span>
                )}
                {thin ? (
                  <span className="exp-thin">not enough data</span>
                ) : (
                  <span className="conv-good">
                    {conv}% <i className="attr-n">n={e.signUps}</i>
                  </span>
                )}
                <span className={`exp-caret ${isOpen ? 'up' : ''}`}>
                  <ChevronDown />
                </span>
              </button>
              <div className={`exp-collapse ${isOpen ? 'open' : ''}`}>
                <div className="exp-collapse-inner">
                  <div className="exp-detail">
                    <FunnelRow name={e.name} cfg={e.cfg} recommended={e.recommended} />
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      {open.size > 0 && FUNNEL_LEGEND}
      <p className="exp-note">
        Current configuration <b>Welcome on · Gate late</b> switched on <b>{currentConfigSince}</b> — read
        the period deltas above against that date. Welcome off · Gate late shows higher completion (38%)
        but on 7 sign-ups, and it produced fewer clients; the recommendation follows conversion, not completion.
      </p>
    </div>
  )
}

function FunnelHealth() {
  const [open, setOpen] = useState(false)
  return (
    <section className="card analytics-card">
      <button
        type="button"
        className="card-head fh-head"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <div className="card-title">
          <ChartIcon />
          <span>Knomee Funnel Health</span>
        </div>
        <span className="fh-toggle">
          {open ? 'Hide' : 'Show'} {open ? <ChevronUp /> : <ChevronDown />}
        </span>
      </button>
      {open && (
        <div className="analytics-body">
          <div className="analytics-metrics">
            {engagement.map((m) => (
              <div className="analytics-metric" key={m.label}>
                <div className="analytics-lbl">{m.label}</div>
                <div className="analytics-num">{m.value}</div>
                <div className={`analytics-sub ${m.tone}`}>{m.sub}</div>
              </div>
            ))}
          </div>
          <p className="analytics-note">
            Aggregate diagnostic only. These totals cannot separate a targeting problem from a follow-up
            problem — use the segmented drop-off above for that.
          </p>
        </div>
      )}
    </section>
  )
}

/** The older Prospect Analytics. `older` tags its title, since the page
    #/analytics opens on now carries the same name. */
function AnalyticsScreen({ onSegmentation, older }: { onSegmentation?: () => void; older?: boolean }) {
  return (
    <>
      {/* Segmentation reads the same book this page does, cut a different way,
          so its way in is here rather than in a demo panel — and opposite the
          title rather than in the tab row, because it takes the page over
          instead of filling the tab body. */}
      <div className="page-title-row">
        <h1 className="page-title">
          Prospect Analytics
          {older && <span className="page-title-tag">Older Version</span>}
        </h1>
        {onSegmentation && (
          <button className="btn btn-outline" type="button" onClick={onSegmentation}>
            Segmentation
          </button>
        )}
      </div>

      {/* 1 ── Impact header */}
      <section className="card analytics-card">
        <header className="card-head">
          <div className="card-title">
            <TargetIcon />
            <span>Your Practice, With Knomee</span>
            <HelpTip side="right" text="Each number against its target or benchmark." />
          </div>
        </header>
        <div className="analytics-body">
          <div className="impact-grid">
            {impactStats.map((s) => (
              <div className="impact-card" key={s.label}>
                <div className="analytics-lbl">{s.label}</div>
                <div className="impact-num">{s.value}</div>
                <div className="impact-compare">{s.compare}</div>
                <div className={`impact-detail ${s.good ? 'good' : ''}`}>{s.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2 ── Hero: who your prospects are × conversion (clickable clusters) */}
      <section className="card analytics-card">
        <header className="card-head">
          <div className="card-title">
            <ChartIcon />
            <span>Who Your Prospects Are — And Which Convert</span>
            <HelpTip side="right" text="Cluster the book by any of the four models. Each row is a segment — click it to see what the label means and how prospects land in it." />
          </div>
        </header>
        <div className="analytics-body">
          <ProspectClusters />
        </div>
      </section>

      {/* 3 ── Does the score work? */}
      <section className="card analytics-card">
        <header className="card-head">
          <div className="card-title">
            <TierBarsIcon />
            <span>Does the Score Work?</span>
            <HelpTip side="right" text="Whether a higher KQ score predicts a client." />
          </div>
        </header>
        <div className="analytics-body">
          <TierSector />
          <div className="tier-hero">
            {byTier.map((t) => {
              const conv = parseInt(t.conv, 10)
              const thin = t.count < MIN_SAMPLE
              return (
                <div className={`tier-hero-row ${thin ? 'thin' : ''}`} key={t.tier}>
                  <span className="thr-name">
                    <i className="swatch" style={{ background: t.color }} />
                    {t.tier} · {t.name}
                  </span>
                  <span className="thr-track" style={{ ['--thr-w' as string]: `${conv}%` }}>
                    <span className="thr-fill" style={{ width: `${conv}%`, background: t.color }} />
                    <b className={`thr-conv ${conv < THR_INSIDE ? 'is-outside' : ''}`}>{t.conv}</b>
                  </span>
                  <span className="thr-meta">
                    <b>n={t.count}</b> · avg KQ {t.avgKQ} · KQ {t.range}
                  </span>
                  {thin && <span className="thr-warn">sample too small to read</span>}
                </div>
              )
            })}
          </div>

          <p className="tier-reading">
            Prospects scored <b>Ready Now</b> convert <b>2.8×</b> more often than <b>Considering</b>.
            Based on your own converted clients — not a projected model.
          </p>
          <p className="analytics-note">
            Tier 3 shows 0% on a single prospect. That is not a finding — one prospect cannot establish a
            rate, and the row is greyed for that reason.
          </p>

          <div className="tier-gauge-block">
            <div className="analytics-lbl">Average KQ Score · all {outcomes.scored} scored</div>
            <div className="outcome-num">{outcomes.avgKQ}</div>
            <KQGauge value={outcomes.avgKQ} />
          </div>
        </div>
      </section>

      {/* 4 ── Marketing reach */}
      <section className="card analytics-card">
        <header className="card-head">
          <div className="card-title">
            <FunnelIcon />
            <span>Is Your Marketing Reaching the Right People?</span>
            <HelpTip side="right" text="Where prospects drop out, and which sources convert." />
          </div>
        </header>
        <div className="analytics-body">
          <div className="analytics-sub-head">Drop-off, segmented</div>
          <SegmentedFunnel />

          <div className="analytics-sub-head">Attribution — ranked by clients produced</div>
          <div className="utm-grid">
            {attribution.map((g) => (
              <AttributionCard key={g.key} label={g.label} rows={g.rows} />
            ))}
          </div>

          <div className="analytics-sub-head">Marketing effectiveness</div>
          <ul className="mkt-eff">
            {marketingEffectiveness.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 5 ── Experiments */}
      <section className="card analytics-card">
        <header className="card-head">
          <div className="card-title">
            <CheckIcon />
            <span>Onboarding Experiments</span>
            <HelpTip side="right" text="Each configuration with the outcome it produced." />
          </div>
        </header>
        <div className="analytics-body">
          <ExperimentTable />
        </div>
      </section>

      {/* 6 ── Funnel health, collapsed */}
      <FunnelHealth />
    </>
  )
}

/* ── Prospect welcome / landing page ─────────────────────────────────────
   The prospect-facing page an advisor's client sees before they start the
   Knomee questionnaire. Reached from the burger menu as a preview. The right
   panel shows an example "Financial ID" — what the prospect walks away with. */
const FID_QUESTIONS = [
  'Should I weigh the tradeoffs between acquiring a company I’m excited about and buying a second home, or are both feasible in the next 5 years?',
  'Given how important family and adventure travel are to me, should I spend more on vacations or a place on the lake?',
  'Given that I value education, how should I be thinking about advanced degrees for my children?',
]
const FID_WANTS = ['Choice / Freedom', 'Adventure & travel', 'Supporting my family', 'Community involvement']

// Two copy versions of the welcome page. They live on separate routes
// (#/welcome and #/welcome-b) so their comment pins never overlap; a discreet
// switcher in the header navigates between the two pages. Only the left column
// changes between them; the right "Financial ID" preview is shared.
type LandingKey = 'a' | 'b'
interface LandingVersion {
  label: string
  firm: string
  eyebrow: string
  headline: string
  sub?: string
  body: string
  checks: string[]
  cta: string
}
// Same reassurance bullets across both versions.
const LANDING_CHECKS = [
  'Takes about 8 minutes',
  'Tailored specifically for your future.',
  'Your responses are private and shared only with Acme Advisors',
]
const LANDING_VERSIONS: Record<LandingKey, LandingVersion> = {
  a: {
    label: 'A',
    firm: 'Acme Advisors',
    eyebrow: 'Prepared for you by Acme Advisors',
    headline: 'Great financial advice starts with understanding you.',
    body: 'Most first meetings focus on numbers. The best ones start with understanding your goals, concerns, priorities, and the questions that matter most to you. Take 8 minutes to clarify what matters so you can make the most of your meeting with Acme Advisors.',
    checks: LANDING_CHECKS,
    cta: 'Get Started',
  },
  b: {
    label: 'B',
    firm: 'Acme Advisors',
    eyebrow: 'Prepared for you by Acme Advisors',
    headline: 'Before You Meet With an Advisor',
    body: 'Spend 8 minutes preparing for a better financial conversation. This guided questionnaire helps you organize your thoughts, identify what’s most important to you, and uncover the financial questions you want answered. When you’re finished, an advisor at Acme Advisors will have a deeper understanding of what’s on your mind—so your conversation can be more personal, focused, and valuable.',
    checks: LANDING_CHECKS,
    cta: 'Begin Questionnaire',
  },
}

function LandingScreen({
  version,
  onSwitch,
}: {
  version: LandingKey
  onSwitch: (v: LandingKey) => void
}) {
  const v = LANDING_VERSIONS[version]
  const firm = v.firm
  return (
    <div className="landing">
      <header className="landing-top">
        <img className="landing-logo" src="./knomee-logo-white.svg" alt="knomee" />
        <span className="landing-firm">{firm.toUpperCase()}</span>
        <div className="landing-actions">
          <div className="landing-ver" role="group" aria-label="Copy version">
            {(['a', 'b'] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={`landing-ver-btn ${version === k ? 'is-on' : ''}`}
                aria-pressed={version === k}
                onClick={() => onSwitch(k)}
              >
                {LANDING_VERSIONS[k].label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="landing-body">
        <div className="landing-left">
          <p className="landing-eyebrow">{v.eyebrow}</p>
          <h1 className="landing-h1">{v.headline}</h1>
          {v.sub && <p className="landing-subhead">{v.sub}</p>}
          <p className="landing-lead">{v.body}</p>
          <ul className="landing-checks">
            {v.checks.map((t) => (
              <li key={t}>
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="#1aa179" strokeWidth="2">
                  <path d="M3 8.4 6.4 12 13 4.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {t}
              </li>
            ))}
          </ul>
          <div className="landing-cta-row">
            <button className="landing-cta" type="button">{v.cta}</button>
          </div>
        </div>

        <div className="landing-right">
          <p className="landing-right-eyebrow">What you&rsquo;ll get</p>
          <div className="fid-card">
            <div className="fid-head">
              <span className="fid-face" aria-hidden>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2a8f83" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M8.5 14.5c.9 1 2.2 1.6 3.5 1.6s2.6-.6 3.5-1.6" strokeLinecap="round" />
                  <path d="M9 9.5v.01M15 9.5v.01" strokeLinecap="round" />
                </svg>
              </span>
              <div className="fid-head-txt">
                <span className="fid-dots" aria-label="5 out of 5">
                  {'●●●●●'} <b>5/5</b>
                </span>
                <span className="fid-conf">Confidence: Strong</span>
              </div>
            </div>

            <div className="fid-body">
              <h3 className="fid-title">Your Financial ID</h3>

              <div className="fid-vals">
                <div className="fid-val fid-val-core">
                  <div className="fid-val-h">
                    <svg viewBox="0 0 16 16" width="14" height="14" fill="#3b6fd4">
                      <path d="M8 1 2.5 3.2v3.4c0 3.3 2.3 6.4 5.5 7.4 3.2-1 5.5-4.1 5.5-7.4V3.2L8 1Z" />
                    </svg>
                    Core Values
                  </div>
                  <p>Family, adventure travel, freedom, and community involvement.</p>
                </div>
                <div className="fid-val fid-val-vision">
                  <div className="fid-val-h">
                    <svg viewBox="0 0 16 16" width="14" height="14" fill="#e07a1f">
                      <path d="M9 1 3 9h4l-1 6 6-8H8l1-6Z" />
                    </svg>
                    Future Vision
                  </div>
                  <p>A place on the lake for family summers, room to travel widely, and the freedom to acquire a business I’m genuinely excited about.</p>
                </div>
              </div>

              <p className="fid-label">I want money to help me with</p>
              <div className="fid-chips">
                {FID_WANTS.map((w) => (
                  <span className="fid-chip" key={w}>{w}</span>
                ))}
              </div>

              <div className="fid-questions">
                <p className="fid-questions-h">
                  <span aria-hidden>💬</span> Your most important questions
                </p>
                <ol className="fid-q-list">
                  {FID_QUESTIONS.map((q, i) => (
                    <li key={q}>
                      <span className="fid-q-n">{i + 1}</span>
                      {q}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
          <p className="landing-right-foot">
            Yours to keep, and shared with {firm} before you meet.
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── Empty dashboard states ─────────────────────────────────────────────
   Same chrome as the populated screens (locked metric/insight bars, toolbar,
   table header) with a centered illustration + CTA. Rendered for Reporting
   always, and for Prospects/Clients when the internal "empty" mode is on. */

type EmptyVariant = 'prospects' | 'clients' | 'analytics'

interface EmptyConfig {
  title: string
  caption: string
  cta?: string
  ctaClass?: string
  subtitle: string
  columns: string[]
}

const emptyConfigs: Record<EmptyVariant, EmptyConfig> = {
  prospects: {
    title: 'My Dashboard',
    caption: 'Your Prospect Dashboard is empty.',
    cta: 'Test Prospect Experience',
    ctaClass: 'empty-cta-prospect',
    subtitle:
      'Experience the prospect journey to preview conversation starters and strategic conversion insights generated for you.',
    /* Its header is the populated table's own (ProspectsHead). */
    columns: [],
  },
  clients: {
    title: 'My Clients',
    caption: 'Your Client Dashboard is empty.',
    cta: 'Test Client Experience',
    ctaClass: 'empty-cta-client',
    subtitle: 'Start inviting clients by clicking the button above.',
    columns: ['Name', 'Household', 'Sentiment', 'Status', 'Last Sign In'],
  },
  analytics: {
    title: 'Analytics',
    caption: 'Your Analytics Dashboard is empty.',
    subtitle: 'Engagement, onboarding funnel and per-tier analytics appear here once prospects start onboarding.',
    columns: [],
  },
}

/** A card the dashboard will have, shown locked. `full` draws its icon at
    full strength, as the dashboard's own card does (My Prospects). */
function LockedBar({ icon, title, full }: { icon: ReactNode; title: string; full?: boolean }) {
  return (
    <div className={`locked-bar${full ? ' is-full-icon' : ''}`}>
      <div className="card-title">
        {icon}
        <span>{title}</span>
      </div>
      <span className="locked-icon">
        <LockIcon />
      </span>
    </div>
  )
}

function EmptyIllustration({ variant }: { variant: EmptyVariant }) {
  return (
    <div className={`empty-illus illus-${variant}`} aria-hidden>
      <span className="illus-disc" />
      <span className="illus-chip chip-1">🧩</span>
      <span className="illus-chip chip-2">🏔️</span>
      <span className="illus-chip chip-3">☀️</span>
      <span className="illus-chip chip-4">🔎</span>
      <i className="illus-dot d1" />
      <i className="illus-dot d2" />
      <i className="illus-dot d3" />
      <i className="illus-dot d4" />
      <i className="illus-dot d5" />
    </div>
  )
}

function EmptyScreen({
  variant,
  onCta,
  onInvite,
}: {
  variant: EmptyVariant
  onCta?: () => void
  /** The Invite button's action. Without one it does nothing, as it always
      has here; the adoption demo's first invite starts from it. */
  onInvite?: () => void
}) {
  const cfg = emptyConfigs[variant]
  return (
    <>
      <h1 className="page-title">{cfg.title}</h1>

      {/* Analytics has no metrics/insights bars, search, or buttons. */}
      {variant !== 'analytics' && (
        <>
          {/* The icons are the ones the dashboard's own cards wear: My
              Prospects' in plum, Clients' in teal. */}
          <LockedBar
            icon={<ChartIcon color={variant === 'prospects' ? '#7639a1' : undefined} />}
            title="Top Line Metrics"
            full={variant === 'prospects'}
          />
          <LockedBar
            icon={<BoltIcon color={variant === 'prospects' ? '#7639a1' : undefined} />}
            title="Actionable Insights"
            full={variant === 'prospects'}
          />

          <div className="toolbar">
            <div className="search-box is-disabled">
              <SearchIcon />
              <input type="text" placeholder="Search name" disabled />
            </div>
            <div className="toolbar-actions">
              <button className="btn btn-outline" type="button" disabled>
                <DownloadIcon /> Download
              </button>
              <button className="btn btn-primary" type="button" onClick={onInvite}>
                <PlusIcon /> Invite
              </button>
            </div>
          </div>
        </>
      )}

      {/* The Prospects table's own header, over no rows, so the empty table
          has the populated one's columns, widths and height. */}
      {variant === 'prospects' && (
        <div className="table-wrap empty-table">
          <table className="prospects-table prospects-cols">
            <ProspectsHead />
          </table>
        </div>
      )}
      {cfg.columns.length > 0 && (
        <div className="table-wrap empty-table">
          <table className="prospects-table">
            <thead>
              <tr>
                <th className="col-check">
                  <input type="checkbox" disabled />
                </th>
                {cfg.columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
                <th className="col-dots" />
              </tr>
            </thead>
          </table>
        </div>
      )}

      <div className="empty-state">
        <p className="empty-caption">{cfg.caption}</p>
        <EmptyIllustration variant={variant} />
        {cfg.cta && (
          <button className={`empty-cta ${cfg.ctaClass ?? ''}`} type="button" onClick={onCta}>
            {cfg.cta}
          </button>
        )}
        <p className="empty-subtitle">{cfg.subtitle}</p>
      </div>
    </>
  )
}

/* ── Invite flow ─────────────────────────────────────────────────────────
   One modal, two kinds (prospect / client), laid out as the product has it
   today: Send Invite Email (an address, Send, and Preview for the email
   itself), Create Personal Link (one person's name and email), and Share
   Link (the link and its QR code, for anyone). Opened from the Invite button
   on either dashboard, defaulting to that dashboard's kind. A prospect's
   invite is sent again as an email from their row (Resend Invite Link).
   Copying, creating and sending each confirm in their own button (a check,
   for a moment) and with the app's toast, which names what happened. All
   data is demo-fake: the links are placeholders and the QR is decorative. */


type InviteKind = 'prospect' | 'client'
type InviteChannel = 'link' | 'qr'

// Paper-plane send glyph, matching the mockup's input affordance.
function SendGlyph() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.5 2.5 9 11" />
      <path d="M17.5 2.5 12 17.5 9 11 2.5 8 17.5 2.5Z" />
    </svg>
  )
}

// Two-sheet copy glyph.
function CopyGlyph() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="7" y="7" width="10" height="10" rx="2" />
      <path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
    </svg>
  )
}

// A chain link: the invite's links, and Create Link.
function LinkGlyph() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8.6 11.4a3.2 3.2 0 0 0 4.5 0l2.6-2.6a3.2 3.2 0 0 0-4.5-4.5l-1 1" />
      <path d="M11.4 8.6a3.2 3.2 0 0 0-4.5 0l-2.6 2.6a3.2 3.2 0 0 0 4.5 4.5l1-1" />
    </svg>
  )
}

// Decorative QR: three finder patterns + a seeded field of modules. It encodes
// nothing — the link beside it is the real (placeholder) share target.
function QrCode({ seed }: { seed: number }) {
  const N = 21
  let s = seed || 1
  const rand = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff
    return s / 0x7fffffff
  }
  const finders: [number, number][] = [
    [0, 0],
    [0, N - 7],
    [N - 7, 0],
  ]
  const rects: { x: number; y: number }[] = []
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      // Separator ring around each finder stays white.
      const nearFinder = finders.some(([fr, fc]) => r >= fr - 1 && r <= fr + 7 && c >= fc - 1 && c <= fc + 7)
      const inFinder = finders.some(([fr, fc]) => r >= fr && r <= fr + 6 && c >= fc && c <= fc + 6)
      let on: boolean
      if (inFinder) {
        const fr = r < 7 ? 0 : N - 7
        const fc = c < 7 ? 0 : N - 7
        const rr = r - fr
        const cc = c - fc
        on = rr === 0 || rr === 6 || cc === 0 || cc === 6 || (rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4)
      } else if (nearFinder) {
        on = false
      } else {
        on = rand() > 0.5
      }
      if (on) rects.push({ x: c, y: r })
    }
  }
  return (
    <svg className="invite-qr-svg" viewBox={`-1 -1 ${N + 2} ${N + 2}`} role="img" aria-label="QR code">
      <rect x={-1} y={-1} width={N + 2} height={N + 2} fill="#fff" />
      {rects.map((m) => (
        <rect key={`${m.x}-${m.y}`} x={m.x} y={m.y} width={1} height={1} fill="#111" />
      ))}
    </svg>
  )
}

/* The invite email, as the person will get it: one of the Activation
   Toolkit's samples (data/inviteEmails.ts), its {{placeholders}} as fields to
   fill in place — the way the toolkit opens a sample — and its button in the
   firm's colour, the colour the toolkit copies it in, linked to this invite.
   Every word of it, the button's too, is edited where it stands: click and
   type. */
type InviteDraft = Pick<InviteEmail, 'subject' | 'message' | 'cta' | 'signoff'>

type Fill = {
  /** Filled in from the demo: the advisor's name, the firm's. Still fields,
      only filled already. */
  known: Record<string, string>
  /** Typed in by the advisor. One value per placeholder, wherever it appears. */
  fields: Record<string, string>
  onField: (k: string, v: string) => void
  /** Send was pressed with fields still empty: they show it. */
  flagged: boolean
}

/** What a placeholder holds now: what was typed, else the demo's own. */
function fieldValue(k: string, { known, fields }: Pick<Fill, 'known' | 'fields'>) {
  return fields[k] ?? known[k] ?? ''
}

/* A field is as wide as what it holds, or its name while empty. The browser
   measures that itself where it can (field-sizing); elsewhere a count of
   characters stands in, a little wide for this face. */
const SIZES_ITSELF = typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content')

/* The words around the fields, read back off the page: text, line breaks,
   and each field as {{its name}}. */
function readFill(node: Node): string {
  let out = ''
  node.childNodes.forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) out += (n as Text).data.replace(/ /g, ' ')
    else if (n instanceof HTMLElement) {
      if (n.dataset.fill) out += `{{${n.dataset.fill}}}`
      else if (n.tagName === 'BR') out += '\n'
      else out += (out && !out.endsWith('\n') ? '\n' : '') + readFill(n)
    }
  })
  return out
}

/* A stretch of the email edited where it stands: its words typed straight
   into it, its placeholders kept as fields. While it is edited the words are
   the browser's — React redrawing them would throw the caret — so they are
   built from the text only when it changes from outside (another sample,
   Reset to Sample), and read back on every keystroke. */
function FillEditor({
  text,
  onText,
  label,
  single,
  className,
  ...fill
}: Fill & {
  text: string
  onText: (t: string) => void
  label: string
  /** One line, as the subject: Enter doesn't break it. */
  single?: boolean
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const shown = useRef<string | null>(null)
  const latest = useRef(fill)
  latest.current = fill

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || text === shown.current) return
    shown.current = text
    el.replaceChildren(
      ...text
        .split(/(\{\{[^}]+\}\})/)
        .filter(Boolean)
        .map((part) => {
          const m = /^\{\{([^}]+)\}\}$/.exec(part)
          if (!m) return document.createTextNode(part)
          const k = m[1].trim()
          const chip = document.createElement('span')
          chip.contentEditable = 'false'
          chip.dataset.fill = k
          const input = document.createElement('input')
          input.className = 'invite-fill'
          input.placeholder = k
          input.setAttribute('aria-label', k)
          input.addEventListener('input', () => latest.current.onField(k, input.value))
          chip.append(input)
          return chip
        }),
    )
  }, [text])

  // Each field shows its value — one per placeholder, however often it
  // appears — and, once Send has asked, whether it is still empty.
  useLayoutEffect(() => {
    ref.current?.querySelectorAll<HTMLElement>('[data-fill]').forEach((chip) => {
      const k = chip.dataset.fill!
      const input = chip.querySelector('input')
      if (!input) return
      const v = fieldValue(k, fill)
      if (input.value !== v) input.value = v
      input.classList.toggle('is-done', !!v.trim())
      input.classList.toggle('is-bad', fill.flagged && !v.trim())
      if (!SIZES_ITSELF) input.style.width = `${Math.max(v.length, k.length) + 1}ch`
    })
  })

  return (
    <div
      ref={ref}
      className={`invite-editable${className ? ` ${className}` : ''}`}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-multiline={!single}
      aria-label={label}
      onInput={(e) => {
        if (e.target !== e.currentTarget) return // a field's own typing
        const t = readFill(e.currentTarget)
        shown.current = t
        onText(single ? t.replace(/\n/g, ' ') : t)
      }}
      onKeyDown={(e) => {
        if (single && e.key === 'Enter' && e.target === e.currentTarget) e.preventDefault()
      }}
    />
  )
}

/* Click anywhere in the email to edit it: a click beside the words — a line's
   label, the margin round the message — goes to the nearest place to type. */
function editNearest(e: ReactMouseEvent<HTMLElement>) {
  const t = e.target as HTMLElement
  if (t.closest('input, button, a, .invite-editable')) return
  const zone = t.closest<HTMLElement>('.invite-mail-head, .invite-mail-body')
  const spots = zone ? [...zone.querySelectorAll<HTMLElement>('.invite-editable, input')] : []
  if (!spots.length) return
  const y = e.clientY
  const off = (el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    return y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0
  }
  const el = spots.reduce((a, b) => (off(b) < off(a) ? b : a))
  e.preventDefault()
  el.focus()
  if (el.isContentEditable) {
    const r = document.createRange()
    r.selectNodeContents(el)
    r.collapse(y < el.getBoundingClientRect().top)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(r)
  }
}

function PencilGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10.8 2.7a1.6 1.6 0 0 1 2.3 2.3L5.6 12.5 2.5 13.5l1-3.1 7.3-7.7Z" />
    </svg>
  )
}

/* The invite as a mail app's compose window: its bar, the From, To and
   Subject lines, the message, and Send at the foot. The message scrolls
   inside the window, so Send stays in sight however long the email is. */
function InviteCompose({
  sample,
  draft,
  edited,
  onDraft,
  onReset,
  missing,
  brand,
  link,
  kind,
  label,
  to,
  onTo,
  toBad,
  onSend,
  sending,
  ...fill
}: Fill & {
  sample: InviteEmail
  draft: InviteDraft
  edited: boolean
  onDraft: (d: InviteDraft) => void
  onReset: () => void
  missing: string[]
  brand: ClientBrand | null
  link: string
  kind: InviteKind
  label: string
  to: string
  onTo: (v: string) => void
  /** Send was pressed with no address: the To line shows it. */
  toBad: boolean
  onSend: () => unknown
  /** Send confirming itself, in the button. */
  sending: boolean
}) {
  const noTo = toBad && !to.trim()
  const sender = fieldValue('Advisor Name', fill).trim() || fill.known['Advisor Name']
  const unfilled = fill.flagged ? missing.length : 0
  /* What still stands between the email and Send, one short line each. */
  const hint = [
    noTo && 'Add an email address.',
    unfilled > 0 && (unfilled === 1 ? 'Fill in the highlighted field.' : 'Fill in the highlighted fields.'),
  ].filter(Boolean)
  return (
    <div className="invite-mail" onMouseDown={editNearest}>
      {/* The toolkit's sample email (activation-playbook .email): a mail
          window's bar, then a pale head with the sender and the subject. */}
      <div className="invite-mail-bar">
        <span className="invite-mail-dots" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <span className="invite-mail-title">New Email</span>
      </div>
      <div className="invite-mail-head">
        {/* The sender follows the sign-off's name as it's typed, as the
            toolkit's From line does. */}
        <div className="invite-mail-from">
          <span className="invite-mail-av" aria-hidden>
            {sender.charAt(0).toUpperCase()}
          </span>
          <span>
            <b>{sender}</b> <span className="invite-mail-org">{fill.known['Firm Name']}</span>
          </span>
        </div>
        <div className={`invite-mail-line${noTo ? ' is-bad' : ''}`}>
          <label className="invite-mail-key" htmlFor="invite-email">
            To
          </label>
          <input
            id="invite-email"
            className="invite-mail-input"
            type="email"
            placeholder={`Add ${kind} email`}
            value={to}
            onChange={(e) => onTo(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSend()}
          />
        </div>
        <FillEditor
          className="invite-mail-subject"
          label="Subject"
          single
          text={draft.subject}
          onText={(subject) => onDraft({ ...draft, subject })}
          {...fill}
        />
      </div>
      <div className="invite-mail-body">
        <div className="invite-mail-brand">
          {brand ? (
            <span className="invite-mail-logo">{brand.logo}</span>
          ) : (
            <>
              <KnomeeMark size={20} /> knomee
            </>
          )}
        </div>
        <FillEditor
          label="Message"
          text={draft.message}
          onText={(message) => onDraft({ ...draft, message })}
          {...fill}
        />
        <span className="invite-cta" title={`Opens ${link}`}>
          <input
            className="invite-cta-text"
            aria-label="Button text"
            placeholder="Button text"
            value={draft.cta}
            style={SIZES_ITSELF ? undefined : { width: `${Math.max(draft.cta.length, 11) + 1}ch` }}
            onChange={(e) => onDraft({ ...draft, cta: e.target.value })}
          />
        </span>
        <FillEditor
          label="Sign-off"
          text={draft.signoff}
          onText={(signoff) => onDraft({ ...draft, signoff })}
          {...fill}
        />
      </div>
      <div className="invite-mail-foot">
        {/* Once it's been changed, the way back to the toolkit's own words. */}
        {edited ? (
          <button className="invite-text-btn" type="button" onClick={onReset}>
            Reset to Sample
          </button>
        ) : (
          <span className="invite-mail-tip">
            <PencilGlyph /> Click anywhere to edit
          </span>
        )}
        {hint.length > 0 && (
          <p className="invite-fill-hint" role="status">
            {hint.map((line) => (
              <span key={line as string}>{line}</span>
            ))}
          </p>
        )}
        <FeedbackButton
          className="invite-pill invite-mail-send"
          aria-label={`Send ${kind} invite`}
          onClick={onSend}
          flashing={sending}
          done={
            <>
              <DoneGlyph /> Sent
            </>
          }
          announce={`${label} email sent`}
        >
          <SendGlyph /> Send
        </FeedbackButton>
      </div>
    </div>
  )
}

// The check an icon-only button swaps to while it confirms.
function DoneGlyph() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4.5 10.5 8.3 14 15.5 6.5" />
    </svg>
  )
}

/* Today's invite links: app.knomee.com/start/ and the invite's code. */
const INVITE_LINKS: Record<InviteKind, string> = {
  prospect: 'app.knomee.com/start/kIIKLERH034847',
  client: 'app.knomee.com/start/cLNT82H7A19023',
}

const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/* A personal link's code, made from who it is for, so the same person gets
   the same link back. Demo only: it opens nothing. */
function personalCode(seed: string) {
  let h = 2166136261
  for (const ch of seed.toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'
  let out = 'p'
  for (let i = 0; i < 13; i++) {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    out += abc[(h >>> 0) % abc.length]
  }
  return out
}

// Clipboard may be blocked inside the embedding iframe; the button's own
// check is the demo's real feedback, so never let a copy failure swallow it.
function copyText(text: string) {
  try {
    navigator.clipboard?.writeText(text).catch(() => {})
  } catch {
    /* ignore — demo still confirms in the button */
  }
}

// A Preview toggle's chevron: down to open, turned up once open.
function ChevronGlyph() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m5.5 8 4.5 4.5L14.5 8" />
    </svg>
  )
}

/* Send Invite Email: an address and Send, the toolkit's email going out as it
   stands. Preview opens the email itself, as its compose window, to read and
   edit before it goes; its To line is the same address. An email with a field
   still empty ("Hi {{First Name}}") is not sent: Send opens the preview with
   the field marked. */
function InviteEmailSend({
  kind,
  label,
  brand,
  custom,
  initialOpen,
  onSent,
}: {
  kind: InviteKind
  label: string
  brand: ClientBrand | null
  /** The adoption demo's own email, shown as the preview in place of this
      one; null for the product's. */
  custom: ReactNode
  initialOpen: boolean
  onSent?: () => void
}) {
  const sample =
    kind === 'prospect'
      ? (INVITE_EMAILS.prospect.find((e) => e.id === PROSPECT_RESEND_EMAIL) ?? INVITE_EMAILS.prospect[0])
      : INVITE_EMAILS.client[0]
  const [open, setOpen] = useState(initialOpen)
  const [to, setTo] = useState('')
  /* The advisor's edits to the email, and what they typed into its fields. */
  const [edits, setEdits] = useState<InviteDraft | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})
  const [flagged, setFlagged] = useState(false)
  const [toBad, setToBad] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const draft = edits ?? sample
  const edited =
    draft.subject !== sample.subject ||
    draft.message !== sample.message ||
    draft.cta !== sample.cta ||
    draft.signoff !== sample.signoff
  const brandId = brand?.id ?? null
  const known: Record<string, string> = {
    'Advisor Name': 'Alex Advisor',
    'Firm Name': toolkitFirmName(brandId) ?? brand?.name ?? 'Beacon Planning',
  }
  const missing = placeholdersIn([draft.subject, draft.message, draft.signoff].join('\n')).filter(
    (k) => !fieldValue(k, { known, fields }).trim(),
  )
  const noTo = toBad && !to.trim()

  const sent = useFlash()
  const send = () => {
    /* The adoption demo's email is sent from its own window. */
    if (custom !== null && !open) {
      setOpen(true)
      return false
    }
    /* No address: the field says so, where it is. An address but a field
       still empty in the email: the preview opens on it. */
    const empty = !to.trim()
    if (empty || missing.length) {
      setToBad(empty)
      if (!empty || open) {
        setFlagged(missing.length > 0)
        setOpen(true)
      }
      window.setTimeout(
        () =>
          boxRef.current
            ?.querySelector<HTMLElement>(empty ? '#invite-email, #invite-send-to' : '.invite-fill.is-bad')
            ?.focus(),
        60,
      )
      return false
    }
    sent.flash()
    setFlagged(false)
    setToBad(false)
    onSent?.()
  }

  return (
    <div className="invite-email-send" ref={boxRef}>
      <div className="invite-sec-head">
        <h3 className="invite-sec-title">
          <MailIcon color="var(--k-grape)" />
          <span>Send Invite Email</span>
        </h3>
        <button
          type="button"
          className={`invite-preview-toggle${open ? ' is-open' : ''}`}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Hide Preview' : 'Preview'}
          <ChevronGlyph />
        </button>
      </div>
      {open ? (
        (custom ?? (
          <InviteCompose
            sample={sample}
            draft={draft}
            edited={edited}
            onDraft={setEdits}
            onReset={() => setEdits(null)}
            missing={missing}
            brand={brand}
            link={INVITE_LINKS[kind]}
            kind={kind}
            label={label}
            to={to}
            onTo={setTo}
            toBad={toBad}
            onSend={send}
            sending={sent.is()}
            known={known}
            fields={fields}
            onField={(k, v) => setFields((f) => ({ ...f, [k]: v }))}
            flagged={flagged}
          />
        ))
      ) : (
        <>
          <label className="invite-field-label" htmlFor="invite-send-to">
            Email
          </label>
          <div className="invite-action-row">
            <input
              id="invite-send-to"
              className={`invite-input${noTo ? ' is-bad' : ''}`}
              type="email"
              autoComplete="off"
              placeholder={`Add ${kind} email`}
              value={to}
              onChange={(e) => setTo(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
            />
            <FeedbackButton
              className="invite-pill"
              aria-label={`Send ${kind} invite email`}
              onClick={send}
              flashing={sent.is()}
              done={
                <>
                  <DoneGlyph /> Sent
                </>
              }
              announce={`${label} email sent`}
            >
              <SendGlyph /> Send
            </FeedbackButton>
          </div>
          {noTo && <p className="invite-field-error">Add an email address.</p>}
        </>
      )}
    </div>
  )
}

/* Create Personal Link: one link for one person, from their name and email.
   No sign-up on their side, and they are on the dashboard from now. Create
   Link waits for all three. Once made, the link shows in place with its Copy,
   which says "Created ✓" first (and the toast); Create Another starts over. */
function PersonalLinkMaker({ label }: { label: string }) {
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [email, setEmail] = useState('')
  const [made, setMade] = useState<{ name: string; link: string } | null>(null)
  const created = useFlash()
  const copied = useFlash()
  const ready = first.trim() !== '' && last.trim() !== '' && LOOKS_LIKE_EMAIL.test(email.trim())

  const create = () => {
    if (!ready) return
    const name = `${first.trim()} ${last.trim()}`
    setMade({ name, link: `app.knomee.com/start/${personalCode(`${name}|${email.trim()}`)}` })
    created.flash()
    toast('Personal link created')
  }

  if (made) {
    return (
      <div className="invite-made">
        <span className="invite-field-label">{made.name}’s link</span>
        <div className="invite-link-box">
          <LinkGlyph />
          <span className="invite-link-text">{made.link}</span>
          <FeedbackButton
            className="invite-pill"
            aria-label={`Copy ${made.name}’s link`}
            onClick={() => {
              copyText(made.link)
              copied.flash()
              toast('Link copied')
            }}
            flashing={created.is() || copied.is()}
            toast={false}
            announce={copied.is() ? 'Link copied' : 'Personal link created'}
            done={
              /* Both confirmations stacked, so the pill keeps one width. */
              <span className="fb-stack">
                <span data-off={copied.is() || undefined}>
                  <DoneGlyph /> Created
                </span>
                <span data-off={!copied.is() || undefined}>
                  <DoneGlyph /> Copied
                </span>
              </span>
            }
          >
            <CopyGlyph /> Copy
          </FeedbackButton>
        </div>
        <button
          className="invite-text-btn invite-made-again"
          type="button"
          onClick={() => {
            setMade(null)
            setFirst('')
            setLast('')
            setEmail('')
          }}
        >
          Create Another
        </button>
      </div>
    )
  }

  return (
    <div className="invite-form">
      <div className="invite-form-row">
        <label className="invite-field">
          <span className="invite-field-label">First name</span>
          <input className="invite-input" autoComplete="off" value={first} onChange={(e) => setFirst(e.target.value)} />
        </label>
        <label className="invite-field">
          <span className="invite-field-label">Last name</span>
          <input className="invite-input" autoComplete="off" value={last} onChange={(e) => setLast(e.target.value)} />
        </label>
      </div>
      <div>
        <label className="invite-field-label" htmlFor="invite-pl-email">
          {label} email
        </label>
        <div className="invite-action-row">
          <input
            id="invite-pl-email"
            className="invite-input"
            type="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && create()}
          />
          <button
            className="invite-pill"
            type="button"
            disabled={!ready}
            title={ready ? undefined : 'Add their name and email first'}
            onClick={create}
          >
            <LinkGlyph /> Create Link
          </button>
        </div>
      </div>
    </div>
  )
}

/* The Invite window, as the product has it today: who is invited (Prospect
   or Client) heads it, then three ways to invite, one under the other: an
   email, a personal link for one person, and the shared link and its QR code
   for anyone. Each is headed by its icon and title; space, not lines, keeps
   them apart. */
function InviteModal({
  initialKind,
  onClose,
  onShared,
  emailPanel,
  initialChannel = 'link',
  brand = null,
}: {
  initialKind: InviteKind
  onClose: () => void
  /** Told when the link or the QR is copied, or the email sent. Optional:
      the adoption demo moves its story on with it; nothing else passes it. */
  onShared?: (how: InviteChannel | 'email') => void
  /** The email preview for a kind (null: the product's own). Optional: only
      the adoption demo passes one, its custom email. */
  emailPanel?: (kind: InviteKind) => ReactNode
  /** 'email' opens it with the email's preview open; the adoption demo does
      when Alex asks to see the email first. */
  initialChannel?: InviteChannel | 'email'
  /** The demo's brand: the email's logo, its button's colour, its firm. */
  brand?: ClientBrand | null
}) {
  const [kind, setKind] = useState<InviteKind>(initialKind)
  const tabInd = useSlideIndicator(kind)
  const label = kind === 'prospect' ? 'Prospect' : 'Client'
  const link = INVITE_LINKS[kind]
  const shareRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // The QR as a picture, for a flyer or a slide. It's drawn once Copy is
  // pressed, so the clipboard is handed a promise of it.
  const copyQr = () => {
    const svg = shareRef.current?.querySelector('.invite-qr-svg')
    if (!svg) return
    try {
      const art = svg.cloneNode(true) as SVGSVGElement
      art.setAttribute('width', '600')
      art.setAttribute('height', '600')
      const png = new Promise<Blob>((resolve, reject) => {
        const img = new Image()
        img.onload = () => {
          const c = document.createElement('canvas')
          c.width = c.height = 600
          c.getContext('2d')?.drawImage(img, 0, 0, 600, 600)
          c.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/png')
        }
        img.onerror = reject
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(art))}`
      })
      navigator.clipboard?.write([new ClipboardItem({ 'image/png': png })]).catch(() => {})
    } catch {
      /* ignore — demo still confirms in the button */
    }
  }

  const bandStyle = useViewportBand(true)
  const custom = emailPanel?.(kind) ?? null

  return (
    <div className="modal-backdrop" style={bandStyle} onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal invite-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            Invite{' '}
            <span className="invite-title-word" key={kind}>
              {label}
            </span>
          </h2>
          <button className="modal-close" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body invite-body">
          <div className="invite-tabs slide-nav" role="tablist" ref={tabInd.ref}>
            {tabInd.box && (
              <span
                className="slide-ind slide-ind-round"
                style={{
                  transform: `translate(${tabInd.box.left}px, ${tabInd.box.top}px)`,
                  width: tabInd.box.width,
                  height: tabInd.box.height,
                }}
              />
            )}
            {(['prospect', 'client'] as InviteKind[]).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={kind === k}
                data-active={kind === k}
                className={`invite-tab ${kind === k ? 'is-on' : ''}`}
                onClick={() => setKind(k)}
              >
                Invite {k === 'prospect' ? 'Prospect' : 'Client'}
              </button>
            ))}
          </div>

          {/* Keyed on the kind, so the sections cross-fade in on each switch
              and start empty: a prospect's address is not a client's. */}
          <div className="invite-secs" role="tabpanel" key={kind}>
            <section className="invite-sec">
              <InviteEmailSend
                kind={kind}
                label={label}
                brand={brand}
                custom={custom}
                initialOpen={initialChannel === 'email'}
                onSent={() => onShared?.('email')}
              />
            </section>

            <section className="invite-sec">
              <div className="invite-sec-head">
                <h3 className="invite-sec-title">
                  <PersonIcon color="var(--k-grape)" />
                  <span>Create Personal Link</span>
                </h3>
              </div>
              <p className="invite-sec-lede">
                One link for one {kind}, no sign up needed. They appear on your dashboard now and their results fill in
                when they finish.
              </p>
              <PersonalLinkMaker label={label} />
            </section>

            <section className="invite-sec" ref={shareRef}>
              <div className="invite-sec-head">
                <h3 className="invite-sec-title">
                  <ShareIcon color="var(--k-grape)" />
                  <span>Share {label} Link</span>
                </h3>
              </div>
              {/* Shown, not a field: the link is the invite's own and isn't
                  typed into. Copy is the modal's pill. */}
              <span className="invite-field-label">Link</span>
              <div className="invite-link-box">
                <LinkGlyph />
                <span className="invite-link-text">{link}</span>
                <FeedbackButton
                  className="invite-pill"
                  aria-label={`Copy ${kind} link`}
                  onClick={() => {
                    copyText(link)
                    onShared?.('link')
                  }}
                  done={
                    <>
                      <DoneGlyph /> Copied
                    </>
                  }
                  announce={`${label} link copied`}
                >
                  <CopyGlyph /> Copy
                </FeedbackButton>
              </div>
              <span className="invite-field-label invite-qr-label">QR Code</span>
              <div className="invite-qr-row">
                <div className="invite-qr-box">
                  <QrCode seed={kind === 'prospect' ? 7 : 23} />
                </div>
                <FeedbackButton
                  className="invite-pill invite-qr-copy"
                  aria-label={`Copy ${kind} QR code`}
                  onClick={() => {
                    copyQr()
                    onShared?.('qr')
                  }}
                  done={
                    <>
                      <DoneGlyph /> Copied
                    </>
                  }
                  announce={`${label} QR code copied`}
                >
                  <CopyGlyph /> Copy
                </FeedbackButton>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}

/* Rewrite Invite, from the insights' banner on people who opened the link
   and never started: the words to share with the link, saying what they get
   at the end (their own Financial ID) and that it takes a few minutes. Edited
   in place; Copy Invite takes the words and the link together. */
const WARMER_INVITE =
  'I’d love you to try Knomee before we talk. It takes a few minutes, and at the end you get your own Financial ID: a clear picture of what your money is for and where you stand. It’s yours to keep, whatever you decide.'

function WarmerInviteModal({ onClose }: { onClose: () => void }) {
  const link = INVITE_LINKS.prospect
  const [text, setText] = useState(WARMER_INVITE)
  const area = useRef<HTMLTextAreaElement>(null)
  /* The box takes its words' height. */
  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [text])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const bandStyle = useViewportBand(true)
  return (
    <div className="modal-backdrop" style={bandStyle} onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="warmer-title">
      <div className="modal invite-modal warmer-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title" id="warmer-title">
            Rewrite Invite
          </h2>
          <button className="modal-close" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body invite-body">
          <label className="warmer-label" htmlFor="warmer-text">
            Share this with your link
          </label>
          <div className="warmer-box">
            <textarea
              id="warmer-text"
              ref={area}
              className="warmer-text"
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <span className="warmer-link">
              <LinkGlyph />
              {link}
            </span>
          </div>
        </div>
        <div className="modal-footer">
          <FeedbackButton
            className="btn btn-primary"
            onClick={() => {
              try {
                navigator.clipboard?.writeText(`${text.trim()}\n\n${link}`).catch(() => {})
              } catch {
                /* ignore: the button and the toast still confirm */
              }
            }}
            done={
              <>
                <DoneGlyph /> Copied
              </>
            }
            announce="Invite copied"
          >
            <CopyGlyph /> Copy Invite
          </FeedbackButton>
        </div>
      </div>
    </div>
  )
}

/* Resend Invite Link, from a prospect's row: their invite again, as the
   toolkit's Cold "No Strings" email (data/inviteEmails.ts) in the compose
   window, already addressed to them and greeting them by name. */
function ResendModal({
  prospect,
  brand,
  onClose,
  onSent,
}: {
  prospect: Prospect
  /** The demo's brand: the email's logo, its button's colour, its firm. */
  brand: ClientBrand | null
  onClose: () => void
  /** It went: Actionable Insights' Nudge banner then reads Nudged today. */
  onSent?: () => void
}) {
  const [email, setEmail] = useState(prospect.email)
  const link = INVITE_LINKS.prospect
  const sample = INVITE_EMAILS.prospect.find((e) => e.id === PROSPECT_RESEND_EMAIL) ?? INVITE_EMAILS.prospect[0]
  /* The advisor's edits to the email, and what they typed into its fields. */
  const [edits, setEdits] = useState<InviteDraft | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})
  const [flagged, setFlagged] = useState(false)
  const [toBad, setToBad] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const draft = edits ?? sample
  const edited =
    draft.subject !== sample.subject ||
    draft.message !== sample.message ||
    draft.cta !== sample.cta ||
    draft.signoff !== sample.signoff
  const brandId = brand?.id ?? null
  const known: Record<string, string> = {
    'Advisor Name': 'Alex Advisor',
    'Firm Name': toolkitFirmName(brandId) ?? brand?.name ?? 'Beacon Planning',
    'First Name': prospect.name.split(' ')[0],
  }
  const missing = placeholdersIn([draft.subject, draft.message, draft.signoff].join('\n')).filter(
    (k) => !fieldValue(k, { known, fields }).trim(),
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // The send button confirms itself; an empty field sends nothing, so it
  // does not claim to have.
  const sent = useFlash()
  const send = () => {
    /* Not without an address, nor with a field still empty — "Hi {{First
       Name}}" is not sent. The window marks what's left and puts the cursor in
       the first of it, as the toolkit's Copy Text waits for it. */
    const noTo = !email.trim()
    if (noTo || missing.length) {
      setToBad(noTo)
      if (missing.length) setFlagged(true)
      window.setTimeout(
        () => panelRef.current?.querySelector<HTMLInputElement>(noTo ? '#invite-email' : '.invite-fill.is-bad')?.focus(),
        60,
      )
      return false
    }
    sent.flash()
    setFlagged(false)
    setToBad(false)
    onSent?.()
  }

  const bandStyle = useViewportBand(true)

  return (
    <div className="modal-backdrop" style={bandStyle} onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal invite-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Resend Invite Link</h2>
          <button className="modal-close" type="button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body invite-body">
          <div className="invite-panel" ref={panelRef}>
            <InviteCompose
              sample={sample}
              draft={draft}
              edited={edited}
              onDraft={setEdits}
              onReset={() => setEdits(null)}
              missing={missing}
              brand={brand}
              link={link}
              kind="prospect"
              label="Prospect"
              to={email}
              onTo={setEmail}
              toBad={toBad}
              onSend={send}
              sending={sent.is()}
              known={known}
              fields={fields}
              onField={(k, v) => setFields((f) => ({ ...f, [k]: v }))}
              flagged={flagged}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function ConvertModal({
  prospect,
  onCancel,
  onConfirm,
}: {
  prospect: Prospect
  onCancel: () => void
  /** With the assets the advisor entered, if any. */
  onConfirm: (assets: number | null) => void
}) {
  const bandStyle = useViewportBand(true)
  /* What the client is bringing over, if the advisor knows it. It becomes this
     client's revenue on Activation Analytics, instead of the firm's average —
     the one field that turns "Knomee brought clients" into dollars. */
  const [assets, setAssets] = useState('')
  const amount = Number(assets.replace(/[^0-9]/g, '')) || 0
  const dollars = (n: number) => `$${n.toLocaleString('en-US')}`
  return (
    <div className="modal-backdrop" style={bandStyle} onClick={onCancel} role="dialog" aria-modal="true">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Convert to Client</h2>
          <button className="modal-close" type="button" aria-label="Close" onClick={onCancel}>
            <CloseIcon />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onConfirm(amount || null)
          }}
        >
          <div className="modal-body">
            <p className="cv-lead">
              <b>{prospect.name}</b> will be sent to your <b>Clients</b> Dashboard.
            </p>
            <label className="cv-field" htmlFor="cv-assets">
              <span className="cv-label">Assets coming in</span>
              <span className="cv-help">
                Optional. With your {(firmFeeRate * 100).toFixed(2)}% fee, it becomes this client’s revenue in
                Activation Analytics.
              </span>
              <input
                id="cv-assets"
                className="cv-input"
                inputMode="numeric"
                autoComplete="off"
                placeholder="e.g. $850,000"
                value={assets}
                onChange={(e) => {
                  const n = Number(e.target.value.replace(/[^0-9]/g, ''))
                  setAssets(n ? dollars(n) : '')
                }}
              />
            </label>
            {amount > 0 && (
              <p className="cv-result">≈ {dollars(revenueFrom(amount))} first-year revenue</p>
            )}
          </div>
          <div className="modal-footer">
            <button className="btn btn-outline" type="button" onClick={onCancel}>
              Cancel
            </button>
            <button className="btn btn-primary" type="submit">
              Convert
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/** A day as the person at the screen calls it: YYYY-MM-DD, local, not UTC. */
const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Who Mark as Joined is about to mark: a live sitting carries its ids, so the
    mark can be recorded; the worked example has none. */
interface JoinTarget {
  key: string
  name: string
  /** The AUM they gave on the flow's "A little about you" ($M), to start the
      field from; null when they gave none. */
  aum: number | null
  entryId: string | null
  token: string | null
}

/* Mark as Joined — the candidate side's Convert to Client. The advisor moves
   to the Joined section of Candidates, and the AUM they bring, if the
   recruiter knows it, becomes theirs in Candidate Analytics' ROI. */
function JoinModal({
  name,
  prefill,
  onCancel,
  onConfirm,
}: {
  name: string
  /** What they answered for their AUM in the flow, if anything: the field
      starts there and stays editable. */
  prefill: number | null
  onCancel: () => void
  /** With the AUM entered, in $M, if any, and the day they joined
      (YYYY-MM-DD, today unless an earlier joiner is being caught up). */
  onConfirm: (aum: number | null, day: string) => void
}) {
  const bandStyle = useViewportBand(true)
  const [aum, setAum] = useState(prefill ? String(prefill) : '')
  const amount = Number(aum) || 0
  const today = localDay(new Date())
  const [day, setDay] = useState(today)
  return (
    <div className="modal-backdrop" style={bandStyle} onClick={onCancel} role="dialog" aria-modal="true">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Mark as Joined</h2>
          <button className="modal-close" type="button" aria-label="Close" onClick={onCancel}>
            <CloseIcon />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onConfirm(amount || null, day && day <= today ? day : today)
          }}
        >
          <div className="modal-body">
            <p className="cv-lead">
              <b>{name}</b> will move to <b>Joined</b>, at the bottom of your Candidates.
            </p>
            {/* Today for someone joining now; an earlier day for an advisor who
                joined before joining could be recorded, so their time to a
                decision is the real one. */}
            <label className="cv-field" htmlFor="sg-day">
              <span className="cv-label">Joined on</span>
              <span className="cv-help">Change it for an advisor who joined earlier.</span>
              <input
                id="sg-day"
                className="cv-input"
                type="date"
                max={today}
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />
            </label>
            <label className="cv-field" htmlFor="sg-aum">
              <span className="cv-label">AUM coming over ($M)</span>
              <span className="cv-help">
                {prefill
                  ? 'From their answer on “A little about you”. Change it if you know better: it becomes this advisor’s AUM in Candidate Analytics.'
                  : 'Optional. It becomes this advisor’s AUM in Candidate Analytics.'}
              </span>
              <input
                id="sg-aum"
                className="cv-input"
                inputMode="decimal"
                autoComplete="off"
                placeholder="e.g. 250"
                value={aum}
                onChange={(e) => setAum(e.target.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1'))}
              />
            </label>
            {amount > 0 && <p className="cv-result">${amount.toLocaleString('en-US')}M in AUM</p>}
          </div>
          <div className="modal-footer">
            <button className="btn btn-outline" type="button" onClick={onCancel}>
              Cancel
            </button>
            <button className="btn btn-primary" type="submit">
              Mark as Joined
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Confetti burst on conversion — ported from the original converting flow.
// Exposes an imperative fire() so it starts the instant Convert is clicked
// (no waiting on the Clients screen to re-render). Pieces spawn across the
// visible band so they're on screen immediately instead of falling in.
export interface ConfettiHandle {
  fire: () => void
}

const Confetti = forwardRef<ConfettiHandle>(function Confetti(_props, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef(0)

  useImperativeHandle(ref, () => ({
    fire() {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      cancelAnimationFrame(rafRef.current)
      const W = (canvas.width = window.innerWidth)
      const H = (canvas.height = window.innerHeight)
      const band = Math.min(H, 900) // keep the burst inside the viewport
      canvas.style.display = 'block'

      const COLORS = ['#a855f7', '#7c3aed', '#b98ddc', '#086375', '#c0ffe7', '#240446', '#d4b3eb', '#6ba1ac', '#e879f9', '#67e8f9']
      const SHAPES = ['rect', 'circle', 'ribbon']
      const pieces = Array.from({ length: 200 }, () => ({
        x: Math.random() * W,
        y: Math.random() * band - 60, // spread across the visible band, on screen now
        w: 6 + Math.random() * 10,
        h: 4 + Math.random() * 6,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
        rot: Math.random() * Math.PI * 2,
        dRot: (Math.random() - 0.5) * 0.14,
        vx: (Math.random() - 0.5) * 3,
        vy: 2 + Math.random() * 3.5,
        sway: (Math.random() - 0.5) * 0.06,
        alpha: 1,
      }))

      const END = Date.now() + 2000
      let fading = false
      const draw = () => {
        ctx.clearRect(0, 0, W, H)
        if (Date.now() >= END && !fading) fading = true
        if (fading) pieces.forEach((p) => (p.alpha -= 0.025))
        pieces.forEach((p) => {
          if (p.alpha <= 0) return
          ctx.save()
          ctx.globalAlpha = Math.max(0, p.alpha)
          ctx.translate(p.x + p.w / 2, p.y + p.h / 2)
          ctx.rotate(p.rot)
          ctx.fillStyle = p.color
          if (p.shape === 'circle') {
            ctx.beginPath()
            ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2)
            ctx.fill()
          } else if (p.shape === 'ribbon') {
            ctx.fillRect(-p.w * 0.4, -p.h / 2, p.w * 0.8, p.h)
          } else {
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
          }
          ctx.restore()
          p.x += p.vx
          p.y += p.vy
          p.vx += p.sway
          p.rot += p.dRot
          p.vy += 0.06
        })
        if (pieces.some((p) => p.alpha > 0)) {
          rafRef.current = requestAnimationFrame(draw)
        } else {
          canvas.style.display = 'none'
        }
      }
      rafRef.current = requestAnimationFrame(draw)
    },
  }))

  useEffect(() => () => cancelAnimationFrame(rafRef.current), [])

  return <canvas ref={canvasRef} className="confetti-canvas" aria-hidden />
})

/* ── Account settings (Profile · Security · Billing · Marketing) ── */

type SettingsSection = 'profile' | 'security' | 'billing' | 'marketing'

function UsageCard({
  accent,
  wash,
  icon,
  title,
  totalNum,
  totalUnit,
  rate,
  rateUnit,
  due,
  dueColor,
}: {
  accent: string
  wash: string
  icon: ReactNode
  title: string
  totalNum: string
  totalUnit: string
  rate: string
  rateUnit: string
  due: string
  dueColor: string
}) {
  return (
    <div className="usage-card" style={{ borderTopColor: accent }}>
      <div className="usage-head">
        <span className="usage-ico" style={{ background: wash }}>
          {icon}
        </span>
        <span className="usage-title">{title}</span>
      </div>
      <div className="usage-cols">
        <div className="usage-col">
          <div className="usage-lbl">Total</div>
          <div className="usage-num">{totalNum}</div>
          <div className="usage-unit">{totalUnit}</div>
        </div>
        <span className="usage-div" />
        <div className="usage-col">
          <div className="usage-lbl">Charged</div>
          <div className="usage-num sm">{rate}</div>
          <div className="usage-unit">{rateUnit}</div>
        </div>
        <span className="usage-div" />
        <div className="usage-col">
          <div className="usage-lbl">Due</div>
          <div className="usage-num due" style={{ color: dueColor }}>
            {due}
          </div>
        </div>
      </div>
    </div>
  )
}

function ClientsGlyph({ color }: { color: string }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
    </svg>
  )
}

function BillingPanel() {
  const { activeClients, conversionsThisYear, paymentMethod, nextInvoice, estClientsNextYear, estRenews } =
    billingBook
  const clientsDue = activeClients * CLIENT_ANNUAL_RATE
  const conversionsDue = conversionsThisYear * CONVERSION_RATE
  const yearTotal = clientsDue + conversionsDue
  const estTotal = estClientsNextYear * CLIENT_ANNUAL_RATE

  return (
    <div className="settings-content billing-content">
      <div className="billing-head">
        <h2 className="settings-h2">My Plan &amp; Billing</h2>
        <button className="btn btn-outline" type="button">
          <DownloadIcon /> Download
        </button>
      </div>

      <div className="bill-split-grid">
        {/* Current year */}
        <div className="bill-year">
          <div className="plan-hero">
            <div className="plan-hero-top">
              <div>
                <div className="plan-hero-eyebrow">This year · 2026</div>
                <div className="plan-hero-sub">Current plan &amp; pricing</div>
              </div>
              <span className="plan-pill grow">Pay as you grow</span>
            </div>
            <div className="plan-hero-bottom">
              <div>
                <div className="plan-hero-lbl">Total due this year</div>
                <div className="plan-hero-amt">{currency(yearTotal)}</div>
              </div>
              <div className="plan-hero-meta">
                {paymentMethod}
                <br />
                next invoice {nextInvoice}
              </div>
            </div>
          </div>

          <UsageCard
            accent="#3dbdaa"
            wash="#E4F6F1"
            icon={<ClientsGlyph color="#0E8C6B" />}
            title="Clients"
            totalNum={String(activeClients)}
            totalUnit="active clients"
            rate={currency(CLIENT_ANNUAL_RATE)}
            rateUnit="/ year each"
            due={currency(clientsDue)}
            dueColor="#3dbdaa"
          />

          <UsageCard
            accent="#a855f7"
            wash="#F3E8FD"
            icon={
              <svg width="17" height="17" viewBox="0 0 24 24" fill="#a855f7" aria-hidden>
                <path d="M13 2 4 14h6l-1 8 9-12h-6z" />
              </svg>
            }
            title="Prospects converted"
            totalNum={String(conversionsThisYear)}
            totalUnit="this year"
            rate={currency(CONVERSION_RATE)}
            rateUnit="one-time each"
            due={currency(conversionsDue)}
            dueColor="#a855f7"
          />
        </div>

        {/* Estimated next year */}
        <div className="bill-year est">
          <div className="plan-hero est">
            <div className="plan-hero-top">
              <div>
                <div className="plan-hero-eyebrow">Estimated · 2027</div>
                <div className="plan-hero-sub">Projected plan &amp; pricing</div>
              </div>
              <span className="plan-pill estimate">Estimate</span>
            </div>
            <div className="plan-hero-bottom">
              <div>
                <div className="plan-hero-lbl">Est. total next year</div>
                <div className="plan-hero-amt">{currency(estTotal)}</div>
              </div>
              <div className="plan-hero-meta">
                Same pricing
                <br />
                renews {estRenews}
              </div>
            </div>
          </div>

          <UsageCard
            accent="#7bb8ae"
            wash="#EAF3F0"
            icon={<ClientsGlyph color="#5a8f81" />}
            title="Clients"
            totalNum={String(estClientsNextYear)}
            totalUnit="clients in 2027"
            rate={currency(CLIENT_ANNUAL_RATE)}
            rateUnit="/ year each"
            due={currency(estTotal)}
            dueColor="#7bb8ae"
          />
        </div>
      </div>

      {/* Billing history */}
      <div className="bill-history">
        <div className="bill-history-head">
          <span>Billing history</span>
        </div>
        <div className="bill-hrow bill-hhead">
          <span className="bh-date">Date</span>
          <span className="bh-item">Item</span>
          <span className="bh-num">Qty</span>
          <span className="bh-num">Rate</span>
          <span className="bh-num">Amount</span>
          <span className="bh-num">Status</span>
        </div>
        {billingHistory.map((r) => (
          <div className="bill-hrow" key={r.date + r.item}>
            <span className="bh-date">{r.date}</span>
            <span className="bh-item">{r.item}</span>
            <span className="bh-num">{r.qty}</span>
            <span className="bh-num">${r.rate}</span>
            <span className="bh-num">{currency(r.amount).replace('.00', '')}</span>
            <span className={`bh-num bh-status ${r.status}`}>{r.status}</span>
          </div>
        ))}
        <div className="bill-hrow bill-hfoot">
          <span className="bh-date">Lifetime</span>
          <span className="bh-item">
            {billingLifetime.clients} clients · {billingLifetime.conversions} conversions
          </span>
          <span className="bh-num" />
          <span className="bh-num" />
          <span className="bh-num bh-total">
            {currency(billingLifetime.total).replace('.00', '')}
          </span>
          <span className="bh-num" />
        </div>
      </div>
    </div>
  )
}

function MarketingPanel() {
  const [checked, setChecked] = useState<Record<string, boolean>>(
    Object.fromEntries(utmKeys.map((k, i) => [k.key, i < 6])),
  )
  const [custom, setCustom] = useState<{ key: string; label: string }[]>([])
  const [newKey, setNewKey] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const all = [...utmKeys, ...custom]
  const toggle = (key: string) => setChecked((c) => ({ ...c, [key]: !c[key] }))
  const addCustom = () => {
    const key = newKey.trim()
    if (!key) return
    setCustom((c) => [...c, { key, label: newDesc.trim() || 'Custom key' }])
    setChecked((c) => ({ ...c, [key]: true }))
    setNewKey('')
    setNewDesc('')
  }

  return (
    <div className="settings-content">
      <h2 className="settings-h2">Marketing</h2>
      <div className="mkt-sub">Allowed Prospect UTM Keys</div>

      <div className="mkt-grid">
        {all.map((k) => (
          <label className="mkt-item" key={k.key}>
            <input type="checkbox" checked={!!checked[k.key]} onChange={() => toggle(k.key)} />
            <span>
              <span className="mkt-label">{k.label}</span>
              <span className="mkt-key">{k.key}</span>
            </span>
          </label>
        ))}
      </div>

      <div className="mkt-add">
        <div className="mkt-add-fields">
          <input
            type="text"
            placeholder="custom_key"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
          />
          <input
            type="text"
            placeholder="Brief description (3–5 words)"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
          />
        </div>
        <button className="mkt-add-btn" type="button" onClick={addCustom}>
          Add
        </button>
      </div>

      <div className="mkt-footer">
        <button className="btn btn-primary" type="button">
          Save Changes
        </button>
      </div>
    </div>
  )
}

function ProfilePanel() {
  return (
    <div className="settings-content">
      <h2 className="settings-h2">Profile details</h2>
      <div className="settings-row">
        <span className="settings-label">Profile</span>
        <div className="settings-value profile-value">
          <span className="avatar avatar-initial profile-avatar">A</span>
          <span>Alex Advisor</span>
        </div>
        <button className="settings-link" type="button">Update Profile</button>
      </div>
      <div className="settings-row">
        <span className="settings-label">Email addresses</span>
        <div className="settings-value">
          <div className="settings-email">
            alex@beaconplan.co <span className="settings-pill">Primary</span>
          </div>
          <button className="settings-link" type="button">+ Add Email Address</button>
        </div>
      </div>
      <div className="settings-row">
        <span className="settings-label">Connected accounts</span>
        <button className="settings-link" type="button">+ Connect Account</button>
      </div>
    </div>
  )
}

function SecurityPanel() {
  return (
    <div className="settings-content">
      <h2 className="settings-h2">Security</h2>
      <div className="settings-row">
        <span className="settings-label">Password</span>
        <span className="settings-value">••••••••••</span>
        <button className="settings-link" type="button">Update Password</button>
      </div>
      <div className="settings-row">
        <span className="settings-label">Active devices</span>
        <div className="settings-value">
          <div className="settings-device">
            <b>Chrome</b> · macOS <span className="settings-pill">This device</span>
          </div>
          <div className="settings-device-meta">San Francisco, US · Today at 3:40 PM</div>
        </div>
      </div>
      <div className="settings-row">
        <span className="settings-label">Delete account</span>
        <button className="settings-link danger" type="button">Delete Account</button>
      </div>
    </div>
  )
}

/* Account Settings. No back link: while it is open, the burger menu's
   Account Settings item reads Dashboard and leads back (TopBar). */
function SettingsScreen() {
  const [section, setSection] = useState<SettingsSection>('billing')
  /* The active section's highlight slides to the one picked. */
  const ind = useSlideIndicator<HTMLElement>(section)
  const nav: { id: SettingsSection; label: string }[] = [
    { id: 'profile', label: 'Profile' },
    { id: 'security', label: 'Security' },
    { id: 'billing', label: 'Billing' },
    { id: 'marketing', label: 'Marketing' },
  ]
  return (
    <main className="content settings-screen">
      <div className="settings-grid">
        <aside className="settings-side">
          {/* The aside stays stretched so its divider runs the full height of
              the panel; the inner block is what stays put as you scroll, the
              same split the profile rail uses. */}
          <div className="settings-side-inner">
            <div className="settings-side-head">
              <h1>Account</h1>
              <p>Manage your account info.</p>
            </div>
            <nav className="settings-nav slide-nav" ref={ind.ref}>
              {ind.box && (
                <span
                  className="slide-ind settings-nav-ind"
                  style={{
                    transform: `translate(${ind.box.left}px, ${ind.box.top}px)`,
                    width: ind.box.width,
                    height: ind.box.height,
                  }}
                />
              )}
              {nav.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className={`settings-nav-item ${section === n.id ? 'active' : ''}`}
                  data-active={section === n.id}
                  onClick={() => setSection(n.id)}
                >
                  {n.label}
                </button>
              ))}
            </nav>
          </div>
        </aside>
        <section className="settings-main">
          {/* Keyed, so each section arrives with its own entrance. */}
          <div className="settings-panel-in" key={section}>
            {section === 'profile' && <ProfilePanel />}
            {section === 'security' && <SecurityPanel />}
            {section === 'billing' && <BillingPanel />}
            {section === 'marketing' && <MarketingPanel />}
          </div>
        </section>
      </div>
    </main>
  )
}

/* ── The firm persona (Dynasty) ───────────────────────────────────────────
   A second product on the same engine: a platform recruiting advisors ONTO
   itself, where the advisor is the one being assessed. It is not a fourth tab
   on the advisor's dashboard — a Dynasty rep never sees an advisor's retail
   prospects, and an advisor never sees Dynasty's recruiting pipeline. So the
   firm view REPLACES the tab bar while it is active, wears its own top-bar
   label, and owns its own routes. */
type FirmScreen = 'firm-candidates' | 'firm-analytics'

/* One tab bar for the whole dashboard: the recruiting pipeline sits beside
   the advisor's own book, candidates first. Each side's analytics fold under
   one Analytics menu at the row's far right — candidates' first again. */
type DashTab = { id: Screen | FirmScreen; label: string; firm?: boolean; icon?: ReactNode }
const dashTabs: DashTab[] = [
  { id: 'firm-candidates', label: 'Candidates', firm: true, icon: <BriefcaseIcon /> },
  { id: 'prospects', label: 'Prospects', icon: <LensIcon /> },
  { id: 'clients', label: 'Clients', icon: <PeopleIcon /> },
]
const analyticsTabs: DashTab[] = [
  /* Each opens on its activation funnel; the page it used to open on is an
     "Older Version" button away, at #/firm-analytics/older and
     #/analytics/prospects. */
  { id: 'firm-analytics', label: 'Candidate Analytics', firm: true },
  { id: 'analytics', label: 'Prospect Analytics' },
]

// ── Hash routing ──────────────────────────────────────────────────────────
// Every page owns a hash (#/clients, #/welcome, …) so a single link opens
// straight to it. Deep links survive reload and work on GitHub Pages with no
// server config. The app runs inside an iframe on the live site, so the route
// is also mirrored up to the parent window's address bar (the URL people copy).
const ROUTE_VIEWS = [
  'prospects',
  'clients',
  'analytics',
  'segmentation',
  /* The API store, from the burger menu; #/api-store/<product> opens one. */
  'api-store',
  'welcome',
  'welcome-b',
  'client-experience',
  'client-mobile',
  'advisor-mobile',
  'advisor-flow',
  'advisor-self',
  /* The advisor flow on the client's own mechanism, adventure by adventure
     as each is built. A page of its own until it replaces the one above. */
  'advisor-journey',
  /* Two halves of the same feature. `advisors` is the directory — who has taken
     the flow — and `advisors/<sitting id>` is one of them, their Business ID on
     the phone. `flow/<token>` is the other end: the link an invited advisor
     opens, which is the flow and nothing else. */
  'advisors',
  'flow',
  'admin',
  'settings',
  'firm-candidates',
  'firm-analytics',
  /* The Intercom adoption demo, from the burger menu: a new advisor's first
     three weeks, step by step. #/adoption-demo/<step id> opens one step. */
  'adoption-demo',
] as const
type RouteView = (typeof ROUTE_VIEWS)[number]

/* A profile is addressed by a slug of the person's name, so a link to one
   survives a refresh: #/prospects/lucas-bauer. */
const profileSlug = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/* The family's own address, made the same way a person's is, so #/clients/
   watson-family sits beside #/clients/emily-watson rather than needing a route
   of its own. */
const HOUSEHOLD_SLUG = profileSlug(clientProfile.household)

function parseHash(): { view: RouteView | null; profile: string | null } {
  if (typeof window === 'undefined') return { view: null, profile: null }
  /* A link the activation toolkit copied carries its UTM tags at the very end,
     after the route (#/flow/<token>?utm_source=…). The route is what comes
     before them; advisorDirectory reads the tags. */
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase()
  const [head, tail] = raw.split('/')
  /* The plain step-by-step advisor flow is retired: an old #/advisor-self link
     opens the advisor journey, and the address says so. */
  if (head === 'advisor-self') {
    window.history.replaceState(null, '', '#/advisor-journey')
    return { view: 'advisor-journey', profile: null }
  }
  const view = (ROUTE_VIEWS as readonly string[]).includes(head) ? (head as RouteView) : null
  return { view, profile: tail || null }
}

export default function App() {
  const { view: initialView, profile: initialProfile } = parseHash()
  const [screen, setScreen] = useState<Screen>(
    initialView === 'clients' || initialView === 'analytics' ? initialView : 'prospects',
  )
  const [converted, setConverted] = useState<Client[]>([])
  const [convertTarget, setConvertTarget] = useState<Prospect | null>(null)
  // When set, a prospect's full "Financial ID" profile page takes over the main
  // area (reached by clicking a prospect's name in the table).
  const [profileProspect, setProfileProspect] = useState<Prospect | null>(() =>
    initialView === 'prospects' && initialProfile
      ? (prospects.find((p) => profileSlug(p.name) === initialProfile) ?? null)
      : null,
  )
  // The client counterpart, opened from a client's name in the Clients table.
  const [profileClient, setProfileClient] = useState<Client | null>(() =>
    initialView === 'clients' && initialProfile
      ? (baseClients.find((c) => profileSlug(c.name) === initialProfile) ?? null)
      : null,
  )
  /* The family page, reached from a client's breadcrumb or from the household
     at the top of their rail. It is addressed under /clients like a person,
     because that is what a household is here — the family one of those rows
     belongs to. */
  const [householdOpen, setHouseholdOpen] = useState(
    initialView === 'clients' && initialProfile === HOUSEHOLD_SLUG,
  )
  /* The app's one toast (src/components/Toaster.tsx), raised from here. */
  const showToast = (msg: string) => toast(msg)
  const confettiRef = useRef<ConfettiHandle>(null)
  // Internal-only: show the empty dashboards. Off by default so the prototype
  // reads as the populated demo; toggled from the top-right menu.
  const [emptyMode, setEmptyMode] = useState(false)
  // White-label demo: null = knomee, otherwise a client brand id.
  /* The demo opens co-branded: Acme is what a room is being shown, and knomee's
     own bar is the variant you switch TO. Null is still "knomee", so nothing
     downstream has to know which way round the default sits. */
  const [brandId, setBrandId] = useState<string | null>('acme')
  const brand = CLIENT_BRANDS.find((b) => b.id === brandId) ?? null
  // Co-brand credit placement: 'centered' (client centered) or 'left' (client
  // leads the left). knomee always renders small + subordinate beneath it.
  const [cobrandLayout, setCobrandLayout] = useState<'centered' | 'left'>('left')
  const [settingsOpen, setSettingsOpen] = useState(initialView === 'settings')
  // Invite modal: null when closed, otherwise the tab it opens on.
  const [inviteKind, setInviteKind] = useState<InviteKind | null>(null)
  /* The prospect whose invite is being sent again, from their row's menu. */
  const [resendTo, setResendTo] = useState<Prospect | null>(null)
  /* Who was resent the link this session (the insights' Nudge). */
  const [nudged, setNudged] = useState<Set<string>>(() => new Set())

  /* A household is not something an advisor sets up and then fills: it exists
     because there is a second person in it. So the app starts with Emily in no
     family at all — her rail offers to add one — and the flow that adds the
     first member is the flow that creates it. Everything that names the Watson
     family (the rail, the table's Household column, the badge on her avatar,
     the family's own page) reads this one piece of state, so none of them can
     claim a family that does not exist yet.

     Except when the address bar asks for the family's page. A link to it — a
     refresh, a bookmark, a URL sent to somebody — is a request to be on a page
     that cannot exist for a household that does not, so the route seeds the
     state with the household as the data has it. Landing anywhere else still
     starts Emily in no family, which is where the flow begins. */
  const HOUSEHOLD_AS_BUILT = {
    name: clientProfile.household,
    members: clientProfile.members,
  }
  const [family, setFamily] = useState<{ name: string; members: HouseholdMember[] } | null>(
    initialView === 'clients' && initialProfile === HOUSEHOLD_SLUG ? HOUSEHOLD_AS_BUILT : null,
  )
  const [familyModal, setFamilyModal] = useState(false)
  const openFamilyModal = () => setFamilyModal(true)
  /* Opening the family's page from anywhere: the table's Household column, a
     member's breadcrumb, the household at the top of their rail. */
  const openHousehold = () => {
    setFamily((f) => f ?? HOUSEHOLD_AS_BUILT)
    setProfileClient(null)
    setHouseholdOpen(true)
  }
  /* The demo's today, so a new member's joined date sits after the others. */
  const JOINED_TODAY = '06/12/2025'
  const addFamilyMember = (name: string, m: NewMember) => {
    const member: HouseholdMember = {
      name: m.name,
      role: m.role,
      joined: JOINED_TODAY,
      /* Invited is a state of its own: on the household, not yet answering. */
      invited: m.invite,
    }
    setFamily((prev) =>
      prev
        ? { ...prev, members: [...prev.members, member] }
        : { name, members: [{ ...clientProfile.members[0] }, member] },
    )
    showToast(
      family
        ? m.invite
          ? `Invite sent to ${m.name}`
          : `${m.name} added to ${family.name}`
        : `${name} created`,
    )
    setFamilyModal(false)
  }
  // Reached from the burger menu rather than the tab bar: it describes how the
  // segments are derived, which is a level below the day-to-day dashboards.
  const [segmentationOpen, setSegmentationOpen] = useState(initialView === 'segmentation')
  /* The older Prospect Analytics, kept whole behind a button on the new one. */
  const [prospectAnalyticsOpen, setProspectAnalyticsOpen] = useState(
    initialView === 'analytics' && initialProfile === 'prospects',
  )
  /* And the older Candidate Analytics, the same way. */
  const [candidateAnalyticsOlder, setCandidateAnalyticsOlder] = useState(
    initialView === 'firm-analytics' && initialProfile === 'older',
  )
  const [apiStoreOpen, setApiStoreOpen] = useState(initialView === 'api-store')
  /* The adoption demo, and which of its steps is showing (null: the first).
     It is its own page — demo bar, the app, the notes — and keeps its own
     brand and its own empty or populated book, so nothing here changes
     while it runs and Exit lands back on the dashboard as it was. */
  const [adoptionOpen, setAdoptionOpen] = useState(initialView === 'adoption-demo')
  const [adoptionStep, setAdoptionStep] = useState<string | null>(
    initialView === 'adoption-demo' ? initialProfile : null,
  )
  const [apiProduct, setApiProduct] = useState<string | null>(
    initialView === 'api-store' ? initialProfile : null,
  )
  // The prospect-facing welcome page, previewed from the burger menu. Its two
  // copy versions are separate routes (#/welcome, #/welcome-b) so their comment
  // pins never overlap.
  const [landingOpen, setLandingOpen] = useState(
    initialView === 'welcome' || initialView === 'welcome-b',
  )
  const [landingVersion, setLandingVersion] = useState<'a' | 'b'>(
    initialView === 'welcome-b' ? 'b' : 'a',
  )
  // The client-facing mobile app (the Adventures the prospect actually walks
  // through), previewed from the burger menu on its own route.
  const [clientExpOpen, setClientExpOpen] = useState(initialView === 'client-experience')
  // Emily's Financial ID in the device frame, opened from the demo menu.
  const [clientMobileOpen, setClientMobileOpen] = useState(initialView === 'client-mobile')
  /* Whose phone: #/client-mobile/<client>. Emily's when the address names no
     one, as it always was. */
  const [clientMobileSlug, setClientMobileSlug] = useState<string | null>(
    initialView === 'client-mobile' ? initialProfile : null,
  )
  const [advisorMobileOpen, setAdvisorMobileOpen] = useState(initialView === 'advisor-mobile')
  /* Marcus's phone restarted from its menu: 0 is his finished journey; each
     restart after that is a fresh, sandboxed run of it. */
  const [marcusRun, setMarcusRun] = useState(0)
  /* Phone or desktop, for the experiences — set from the D panel. */
  const device = useDeviceMode()
  /* A profile's Open Experience (deviceMode.ts): that person's journey, on
     the phone first — the D panel switches it to desktop — and the menu's
     Close Experience returns to the page it was opened from. */
  /* A client's experience is their own phone; a converted prospect's is the
     journey she took as one (she has no phone of her own in the demo data). */
  const experienceOfClient = (c: Client) => {
    const slug = profileSlug(c.name)
    if (baseClients.some((b) => profileSlug(b.name) === slug))
      return () => openExperience(`#/client-mobile/${slug}`)
    if (slug === 'sarah-mitchell') return () => openExperience('#/client-experience/complete')
    return undefined
  }
  // The same five adventures pointed at the advisor's own decision — the
  // Dynasty case, where the person answering is the prospect being recruited.
  const [advisorFlowOpen, setAdvisorFlowOpen] = useState(initialView === 'advisor-flow')
  // The same five adventures with the answers taken out — the page where the
  // person reading the demo takes the flow themselves. The walkthrough above is
  // Marcus's and stays pre-filled; this one starts empty and computes its
  // Business ID, readiness and Toolkit from whatever is typed into it.
  const [advisorSelfOpen, setAdvisorSelfOpen] = useState(initialView === 'advisor-self')
  const [advisorJourneyOpen, setAdvisorJourneyOpen] = useState(initialView === 'advisor-journey')
  /* The directory, and whichever of the two things behind a route we are still
     fetching. Both are read from Firestore on mount rather than held in the
     bundle: the whole point of them is that they were written by somebody on
     another device. Null while in flight, and the screens say so. */
  /* The testing list is gone — its entries live in the firm's candidate table
     — so the directory route lands there. */
  const [directoryOpen, setDirectoryOpen] = useState(false)
  const [viewEntryId, setViewEntryId] = useState<string | null>(
    initialView === 'advisors' ? initialProfile : null,
  )
  /* #/advisors/<id>/phone: the same candidate on the phone they answered on —
     the demo controls' Desktop / Mobile switch on a recruit page. */
  const [viewEntryPhone, setViewEntryPhone] = useState(
    () => typeof window !== 'undefined' && /^#\/?advisors\/[^/]+\/phone/i.test(window.location.hash),
  )
  /* #/client-experience/complete: Sarah's phone with all five adventures done
     and Life Events up next — the demo controls' Mobile side of her page. */
  const [clientExpComplete, setClientExpComplete] = useState(
    () => typeof window !== 'undefined' && /^#\/?client-experience\/complete/i.test(window.location.hash),
  )
  /* #/client-experience/end and #/advisor-journey/end: the phone opened on the
     end of the journey — every adventure done, Share, the bar explained —
     without taking the five to get there. The advisor's is a sandboxed
     sheet: nothing on it is saved or sent to the directory. */
  const [clientExpEnd, setClientExpEnd] = useState(
    () => typeof window !== 'undefined' && /^#\/?client-experience\/end/i.test(window.location.hash),
  )
  const [advisorJourneyEnd, setAdvisorJourneyEnd] = useState(
    () => typeof window !== 'undefined' && /^#\/?advisor-journey\/end/i.test(window.location.hash),
  )
  const [viewEntry, setViewEntry] = useState<Entry | null>(null)
  const [inviteToken, setInviteToken] = useState<string | null>(
    initialView === 'flow' ? initialProfile : null,
  )
  const [invite, setInvite] = useState<Invite | null>(null)
  /* Told apart from "still loading": a link whose token is not in the directory
     is a real answer, and the person holding it needs to be told rather than
     left watching a spinner. */
  const [inviteMissing, setInviteMissing] = useState(false)
  const [entryMissing, setEntryMissing] = useState(false)

  useEffect(() => {
    if (!viewEntryId) return
    setViewEntry(null)
    setEntryMissing(false)
    let live = true
    void readEntry(viewEntryId).then(({ value }) => {
      if (!live) return
      if (value) setViewEntry(value)
      else setEntryMissing(true)
    })
    return () => {
      live = false
    }
  }, [viewEntryId])

  useEffect(() => {
    if (!inviteToken) return
    setInvite(null)
    setInviteMissing(false)
    let live = true
    void readInvite(inviteToken).then(({ value }) => {
      if (!live) return
      if (value) setInvite(value)
      else setInviteMissing(true)
    })
    return () => {
      live = false
    }
  }, [inviteToken])
  /* An invited advisor gets the version for the device they opened the link
     on: the phone's on a phone (no frame — a handset is never drawn inside a
     phone) and the desktop's on a computer, decided again if the window is
     resized. The demo's own experiences keep the presenter's D-panel choice. */
  useEffect(() => {
    if (!inviteToken) return
    const pick = () => setDeviceMode(isPhoneScreen() ? 'mobile' : 'desktop')
    pick()
    window.addEventListener('resize', pick)
    return () => window.removeEventListener('resize', pick)
  }, [inviteToken])
  // Dev toggle between the advisor persona (the default demo) and the manager /
  // admin persona who oversees 100 advisors. Off = advisor.
  const [adminView, setAdminView] = useState(initialView === 'admin')
  // The firm (Dynasty) persona — see the note above `firmTabs`. Its screens
  // replace the advisor's entirely while it is on.
  const isFirmRoute = (v: RouteView | null): v is FirmScreen =>
    v === 'firm-candidates' || v === 'firm-analytics'
  const [firmView, setFirmView] = useState(
    isFirmRoute(initialView) || (initialView === 'advisors' && !initialProfile),
  )
  const [firmScreen, setFirmScreen] = useState<FirmScreen>(
    isFirmRoute(initialView) ? initialView : 'firm-candidates',
  )
  /* The dashboard's one tab bar follows whichever side is showing. */
  const dashInd = useSlideIndicator<HTMLElement>(firmView ? firmScreen : screen)
  // Only Marcus Hale's flow is complete, so he is the one candidate with a
  // profile behind his name.
  const [candidateOpen, setCandidateOpen] = useState(
    initialView === 'firm-candidates' && initialProfile === profileSlug(candidate.name),
  )

  // The single view the app is showing right now — the source of truth the
  // URL hash reflects.
  const currentView: RouteView = adoptionOpen
    ? 'adoption-demo'
    : firmView
    ? firmScreen
    : adminView
    ? 'admin'
    : settingsOpen
      ? 'settings'
      : segmentationOpen
        ? 'segmentation'
        : apiStoreOpen
        ? 'api-store'
        : landingOpen
          ? landingVersion === 'b'
            ? 'welcome-b'
            : 'welcome'
          : inviteToken
            ? 'flow'
            : directoryOpen || viewEntryId
            ? 'advisors'
            : advisorJourneyOpen
            ? 'advisor-journey'
            : advisorSelfOpen
            ? 'advisor-self'
            : advisorFlowOpen
            ? 'advisor-flow'
            : advisorMobileOpen
              ? 'advisor-mobile'
              : clientMobileOpen
              ? 'client-mobile'
              : clientExpOpen
              ? 'client-experience'
              : (screen as RouteView)

  // Expose the current screen to the commenting overlay so comment pins are
  // scoped per screen (a pin dropped on Prospects doesn't show on Clients).
  // It is `currentView` itself rather than a second hand-written chain: that
  // chain had no branch for the advisor flow or settings, so a pin dropped on
  // either was filed under whichever table screen happened to be behind it.
  useEffect(() => {
    ;(window as unknown as { __ccScreenId?: string }).__ccScreenId = currentView
  }, [currentView])

  /* A new dashboard (or any other view) opens at its top, not wherever the last
     one was scrolled to. The live site runs in the overlay's iframe, which is
     sized to the page, so the parent is what scrolls there — both are reset. */
  useEffect(() => {
    window.scrollTo(0, 0)
    try {
      if (window.parent && window.parent !== window) window.parent.scrollTo(0, 0)
    } catch {
      /* cross-origin parent — ignore */
    }
  }, [currentView])

  // ── Demo layer (the overlay's D panel) ──
  // The panel lives in the parent frame, outside this app, so it never shows up
  // in the demo itself. It drives navigation through the hash (below); these two
  // effects cover the rest: the state it shows, and the state it sets.
  useEffect(() => {
    if (!window.parent || window.parent === window) return
    try {
      window.parent.postMessage(
        {
          type: 'cc-demo-state',
          view: currentView,
          empty: emptyMode,
          brand: brandId,
          cobrand: cobrandLayout,
          /* `primary` too: the panel tints its brand toggle with the colour
             this app actually paints the bar with, so the two cannot drift. */
          brands: CLIENT_BRANDS.map((b) => ({ id: b.id, name: b.name, primary: b.primary })),
          // Phone or desktop, for an experience: the panel's Mobile/Desktop
          // switch shows it.
          device,
          // Whose page is open over the table, if anyone's. The panel offers
          // the phone rendering as a view of THIS page, so it has to know
          // there is one — and it hides the controls a profile covers up.
          profile: clientMobileOpen
            ? (clientMobileSlug ?? 'emily-watson')
            : profileClient
            ? profileSlug(profileClient.name)
            : profileProspect
              ? profileSlug(profileProspect.name)
              : candidateOpen
                ? profileSlug(candidate.name)
                : null,
        },
        '*',
      )
    } catch {
      /* cross-origin parent — ignore */
    }
  }, [currentView, emptyMode, brandId, cobrandLayout, profileClient, profileProspect, candidateOpen, device])

  useEffect(() => {
    const onDemo = (e: MessageEvent) => {
      const d = e.data as { type?: string; key?: string; value?: unknown } | null
      if (!d || d.type !== 'cc-demo-set') return
      if (d.key === 'brand') setBrandId(typeof d.value === 'string' ? d.value : null)
      if (d.key === 'cobrand') setCobrandLayout(d.value === 'centered' ? 'centered' : 'left')
      if (d.key === 'device') setDeviceMode(d.value === 'desktop' ? 'desktop' : 'mobile')
    }
    window.addEventListener('message', onDemo)
    return () => window.removeEventListener('message', onDemo)
  }, [])

  // ── Routing: URL hash ⇄ nav state ──
  /* Whether the route about to be written came from the address itself: the
     first load, or a hash the browser just moved to (Back, a link, the
     overlay). Then a different spelling is only tidied in place. Anything else
     is a step taken in the app — a name clicked, a tab changed — and gets its
     own history entry, or the browser's Back skips straight past it. */
  const routeFromAddress = useRef(true)
  useEffect(() => {
    const applyView = (v: RouteView, slug: string | null) => {
      // A profile is a layer over a view, and the route carries which one — so
      // #/clients on its own still closes whatever profile was open.
      setProfileProspect(
        v === 'prospects' && slug
          ? (prospects.find((p) => profileSlug(p.name) === slug) ?? null)
          : null,
      )
      setProfileClient(
        v === 'clients' && slug
          ? (baseClients.find((c) => profileSlug(c.name) === slug) ?? null)
          : null,
      )
      const wantsHousehold = v === 'clients' && slug === HOUSEHOLD_SLUG
      /* Navigating to the family's own address is the same request as loading
         it: the page exists, so the family does. */
      if (wantsHousehold) setFamily((f) => f ?? HOUSEHOLD_AS_BUILT)
      setHouseholdOpen(wantsHousehold)
      setAdminView(v === 'admin')
      setFirmView(isFirmRoute(v) || (v === 'advisors' && !slug))
      if (isFirmRoute(v)) setFirmScreen(v)
      if (v === 'advisors' && !slug) setFirmScreen('firm-candidates')
      setCandidateOpen(v === 'firm-candidates' && slug === profileSlug(candidate.name))
      setSettingsOpen(v === 'settings')
      setSegmentationOpen(v === 'segmentation')
      setProspectAnalyticsOpen(v === 'analytics' && slug === 'prospects')
      setCandidateAnalyticsOlder(v === 'firm-analytics' && slug === 'older')
      setApiStoreOpen(v === 'api-store')
      setApiProduct(v === 'api-store' ? slug : null)
      setAdvisorFlowOpen(v === 'advisor-flow')
      setAdvisorSelfOpen(v === 'advisor-self')
      setAdvisorJourneyOpen(v === 'advisor-journey')
      setAdvisorJourneyEnd(v === 'advisor-journey' && /^#\/?advisor-journey\/end/i.test(window.location.hash))
      setDirectoryOpen(false)
      setViewEntryId(v === 'advisors' ? slug : null)
      setViewEntryPhone(v === 'advisors' && /^#\/?advisors\/[^/]+\/phone/i.test(window.location.hash))
      setInviteToken(v === 'flow' ? slug : null)
      setLandingOpen(v === 'welcome' || v === 'welcome-b')
      setClientExpOpen(v === 'client-experience')
      setClientExpComplete(v === 'client-experience' && /^#\/?client-experience\/complete/i.test(window.location.hash))
      setClientExpEnd(v === 'client-experience' && /^#\/?client-experience\/end/i.test(window.location.hash))
      setClientMobileOpen(v === 'client-mobile')
      setClientMobileSlug(v === 'client-mobile' ? slug : null)
      setAdvisorMobileOpen(v === 'advisor-mobile')
      if (v === 'welcome') setLandingVersion('a')
      if (v === 'welcome-b') setLandingVersion('b')
      if (v === 'prospects' || v === 'clients' || v === 'analytics') setScreen(v)
      setAdoptionOpen(v === 'adoption-demo')
      setAdoptionStep(v === 'adoption-demo' ? slug : null)
      /* The demo shows the Prospects tab; leaving it lands there. */
      if (v === 'adoption-demo') setScreen('prospects')
    }
    const syncFromHash = () => {
      const { view, profile } = parseHash()
      if (!view) return
      routeFromAddress.current = true
      applyView(view, profile)
    }
    // The parent (comment-overlay) frame forwards its address-bar hash here.
    const onMessage = (e: MessageEvent) => {
      const d = e.data
      if (d && d.type === 'cc-nav' && typeof d.hash === 'string' && window.location.hash !== d.hash) {
        window.location.hash = d.hash
      }
    }
    window.addEventListener('hashchange', syncFromHash)
    window.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('hashchange', syncFromHash)
      window.removeEventListener('message', onMessage)
    }
  }, [])

  // State → hash, and mirror the route up to the parent window's address bar
  // (the URL people actually copy on the live site).
  useEffect(() => {
    const open =
      currentView === 'adoption-demo'
        ? adoptionStep
        : currentView === 'prospects' && profileProspect
        ? profileSlug(profileProspect.name)
        : currentView === 'clients' && householdOpen && family
          ? HOUSEHOLD_SLUG
          : currentView === 'clients' && profileClient
            ? profileSlug(profileClient.name)
          : currentView === 'firm-candidates' && candidateOpen
            ? profileSlug(candidate.name)
            : currentView === 'advisors' && viewEntryId
              ? viewEntryId + (viewEntryPhone ? '/phone' : '')
              : currentView === 'flow' && inviteToken
                ? inviteToken
                : currentView === 'client-experience' && clientExpComplete
                  ? 'complete'
                  : (currentView === 'client-experience' && clientExpEnd) ||
                      (currentView === 'advisor-journey' && advisorJourneyEnd)
                    ? 'end'
                  : currentView === 'client-mobile' && clientMobileSlug
                    ? clientMobileSlug
                    : currentView === 'api-store' && apiProduct
                      ? apiProduct
                      : currentView === 'analytics' && prospectAnalyticsOpen
                        ? 'prospects'
                        : currentView === 'firm-analytics' && candidateAnalyticsOlder
                          ? 'older'
                          : null
    const hash = open ? `#/${currentView}/${open}` : `#/${currentView}`
    if (window.location.hash !== hash) {
      if (routeFromAddress.current) window.history.replaceState(null, '', hash)
      else window.history.pushState(null, '', hash)
    }
    routeFromAddress.current = false
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({ type: 'cc-route', hash }, '*')
      } catch {
        /* cross-origin parent — ignore */
      }
    }
  }, [
    currentView,
    profileProspect,
    profileClient,
    householdOpen,
    family,
    candidateOpen,
    viewEntryId,
    viewEntryPhone,
    inviteToken,
    clientExpComplete,
    clientExpEnd,
    advisorJourneyEnd,
    clientMobileSlug,
    apiProduct,
    prospectAnalyticsOpen,
    candidateAnalyticsOlder,
    adoptionStep,
  ])

  // Esc closes the convert modal.
  useEffect(() => {
    if (!convertTarget) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConvertTarget(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [convertTarget])

  /* Mark as Joined — the firm's Convert to Client. A live sitting's mark is
     kept in the directory, where Candidate Analytics counts it; the worked
     example's (Marcus) lasts the session. Read again each time the firm view
     opens, so a mark made on another machine shows. */
  const [joinedMarks, setJoinedMarks] = useState<Record<string, Joined>>({})
  const [joinTarget, setJoinTarget] = useState<JoinTarget | null>(null)
  useEffect(() => {
    if (!firmView) return
    void listJoined().then(({ values }) =>
      setJoinedMarks((m) => ({ ...Object.fromEntries(values.map((v) => [v.id, v])), ...m })),
    )
  }, [firmView])
  useEffect(() => {
    if (!joinTarget) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setJoinTarget(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [joinTarget])
  const joinTargetOf = (c: Candidate): JoinTarget => ({
    key: joinKey(c),
    name: c.name,
    aum: c.aum > 0 ? c.aum : null,
    entryId: 'entryId' in c ? (c as LiveCandidate).entryId : null,
    token: 'entryId' in c ? (c as LiveCandidate).token : null,
  })
  const confirmJoin = (aum: number | null, day: string) => {
    if (!joinTarget) return
    const t = joinTarget
    /* Today keeps the moment; an earlier day is held at its noon, UTC, so the
       day read back off the string is the one picked, wherever it's read. */
    const now = new Date()
    const at = day === localDay(now) ? now.toISOString() : `${day}T12:00:00.000Z`
    setJoinedMarks((m) => ({ ...m, [t.key]: { id: t.key, token: t.token, at, aum } }))
    if (t.entryId) void noteJoined(t.entryId, t.token, aum, at)
    confettiRef.current?.fire()
    setJoinTarget(null)
    showToast(aum ? `Marked as Joined · $${aum.toLocaleString('en-US')}M AUM recorded` : 'Marked as Joined')
  }
  /* And back: the advisor returns to their tier. */
  const unjoin = (c: Candidate) => {
    const key = joinKey(c)
    setJoinedMarks((m) => {
      const n = { ...m }
      delete n[key]
      return n
    })
    if ('entryId' in c) void dropJoined((c as LiveCandidate).entryId)
    showToast('No longer marked as joined')
  }

  const confirmConvert = (assets: number | null = null) => {
    if (!convertTarget) return
    const already = converted.some((c) => c.email === convertTarget.email)
    if (!already) {
      setConverted((prev) => [convertedClient(convertTarget.name, convertTarget.email), ...prev])
    }
    confettiRef.current?.fire() // fire immediately, before the heavy screen switch
    /* Converted from her own page: the page becomes her client page — the
       client design, rail and all — rather than leaving a prospect page open
       over a table she is no longer in. */
    if (profileProspect && profileProspect.email === convertTarget.email) {
      setProfileProspect(null)
      setProfileClient(convertedClient(convertTarget.name, convertTarget.email))
    }
    setConvertTarget(null)
    setScreen('clients')
    showToast(assets ? `Converted to Client · $${assets.toLocaleString('en-US')} in assets recorded` : 'Converted to Client')
  }
  /* And back: a converted prospect returns to the Prospects table. */
  const demote = (c: Client) => {
    setConverted((prev) => prev.filter((o) => o.email !== c.email))
    if (profileClient?.email === c.email) setProfileClient(null)
    showToast('Converted to Prospect')
  }
  const convertedEmails = new Set(converted.map((c) => c.email))

  const clients = [...converted, ...baseClients]

  // The prospect welcome page is a standalone full-screen page — it takes over
  // the whole viewport with its own header, not embedded in the advisor shell.
  if (landingOpen) {
    return (
      <>
        <LandingScreen version={landingVersion} onSwitch={setLandingVersion} />
        {brand && <PoweredBy />}
      </>
    )
  }

  // Same for the client's mobile app: the phone is the whole page, and the way
  // back to the advisor side lives in the phone's own menu.
  // Marcus's Business ID in the same frame. The firm side has its own
  // profile page, so it gets its own phone route rather than sharing hers.
  if (advisorMobileOpen) {
    /* Marcus's phone is the advisor journey — the one advisors answer on now —
       carrying his answers, every adventure taken to its end. Read-only: it
       is the worked example, so nothing done on it is saved or sent. */
    const marcus = sampleAnswers()
    marcus.finished = Object.fromEntries(advisorAdventures.map((r) => [r.id, marcus.completed]))
    /* Restarted: his journey from the welcome, his sample on every Skip, and
       nothing saved or sent anywhere. */
    if (marcusRun > 0)
      return (
        <>
          <AdvisorSelfScreen
            key={`self-marcus-run-${marcusRun}`}
            rich
            mode="demo"
            sandbox
            askSignUp
            entry={entryOf({ ...emptyAnswers(), identity: marcus.identity }, null, 'Marcus Hale')}
            brand={brand}
            onRestartDemo={() => setMarcusRun((n) => n + 1)}
            onBackToProfile={() => backToProfile('#/firm-candidates/marcus-hale')}
            onExit={() => setAdvisorMobileOpen(false)}
          />
          {brand && <PoweredBy />}
        </>
      )
    return (
      <>
        <AdvisorSelfScreen
          key="self-marcus-phone"
          rich
          mode="view"
          phone
          /* His finished journey is a signed-in advisor's, so his Business ID
             opens straight away; the sign-up comes back when he restarts. */
          onRestartDemo={() => setMarcusRun(1)}
          onBackToProfile={() => backToProfile('#/firm-candidates/marcus-hale')}
          entry={entryOf(marcus, null, 'Marcus Hale')}
          brand={brand}
          onExit={() => setAdvisorMobileOpen(false)}
        />
        {brand && <PoweredBy />}
      </>
    )
  }

  if (clientMobileOpen) {
    return (
      <>
        <ClientMobileScreen
          key={clientMobileSlug ?? 'emily'}
          client={clientMobileSlug ? baseClients.find((c) => profileSlug(c.name) === clientMobileSlug) : undefined}
          onExit={() => setClientMobileOpen(false)}
          onBackToProfile={() => backToProfile(`#/clients/${clientMobileSlug ?? 'emily-watson'}`)}
          onAccountSettings={() => {
            setClientMobileOpen(false)
            setSettingsOpen(true)
          }}
        />
        {brand && <PoweredBy />}
      </>
    )
  }

  if (clientExpOpen) {
    return (
      <>
        <ClientExperienceScreen
          key={clientExpEnd ? 'end' : clientExpComplete ? 'complete' : 'fresh'}
          brand={brand}
          complete={clientExpComplete || clientExpEnd}
          end={clientExpEnd}
          onExit={() => setClientExpOpen(false)}
          onBackToProfile={() => backToProfile('#/prospects/sarah-mitchell')}
        />
        {brand && <PoweredBy />}
      </>
    )
  }

  if (advisorFlowOpen) {
    return (
      <>
        <AdvisorFlowScreen
          brand={brand}
          onExit={() => {
            /* Out of the flow and into the dashboard that reads it, rather
               than back to the advisor product, which has nothing to do with
               the eight minutes you just walked. */
            setAdvisorFlowOpen(false)
            setFirmView(true)
            setFirmScreen('firm-candidates')
          }}
        />
        {brand && <PoweredBy />}
      </>
    )
  }

  if (advisorJourneyOpen) {
    if (advisorJourneyEnd) {
      /* Every adventure finished on the demo's sample sheet, opened on the
         end of the journey. Sandboxed, so it never reaches the directory. */
      const done = sampleAnswers()
      done.finished = Object.fromEntries(advisorAdventures.map((r) => [r.id, done.completed]))
      return (
        <>
          <AdvisorSelfScreen
            key="self-journey-end"
            rich
            mode="demo"
            sandbox
            end
            entry={entryOf(done, null, done.identity.name || 'Marcus Hale')}
            onExit={() => setAdvisorJourneyOpen(false)}
            brand={brand}
          />
          {brand && <PoweredBy />}
        </>
      )
    }
    return (
      <>
        <AdvisorSelfScreen key="self-journey" rich onExit={() => setAdvisorJourneyOpen(false)} brand={brand} />
        {brand && <PoweredBy />}
      </>
    )
  }

  if (advisorSelfOpen) {
    return (
      <>
        {/* Keyed, and so are the other two. All three branches return the same
            element type at the same position in the tree, so without a key
            React keeps one instance and only swaps the props — carrying the
            answer sheet from one mode into the next. That is how reading
            somebody's Business ID and then opening the demo flow wrote their
            sitting back to the directory stripped of its invite. */}
        <AdvisorSelfScreen
          key="self-demo"
          onExit={() => setAdvisorSelfOpen(false)}
          brand={brand}
        />
        {brand && <PoweredBy />}
      </>
    )
  }

  /* An invited advisor's link. This branch is above every dashboard on purpose:
     whoever opens it sees the flow and no way out of it, because the link was
     sent to somebody who is not running the demo. */
  if (inviteToken) {
    if (inviteMissing) {
      return (
        <div className="page">
          <main className="content">
            <h1 className="page-title">That link has expired</h1>
            <p className="adir-note">
              No invitation matches it. Ask whoever sent it for a new one — links are made one
              per advisor, so a fresh one takes them a moment.
            </p>
          </main>
        </div>
      )
    }
    if (!invite) {
      return (
        <div className="page">
          <main className="content">
            <h1 className="page-title">Opening your flow…</h1>
          </main>
        </div>
      )
    }
    /* The bar the link was sent under, not whichever brand the demo happens to
       be showing. An invited advisor never touched the demo's brand toggle, and
       the person who made the link already decided this. Invites written before
       there was a choice have no brand and are knomee's, which is the default
       either way. */
    const sentAs =
      invite.brand === 'acme' ? (CLIENT_BRANDS.find((b) => b.id === 'acme') ?? null) : null
    return (
      <>
        {/* The official journey: an invited advisor answers on the advisor
            journey — the adventures on the client's own mechanism — and what
            they answer is saved under their link and reaches the directory
            and the firm's dashboard as it goes. */}
        <AdvisorSelfScreen
          key={`self-invited-${invite.token}`}
          rich
          mode="invited"
          invite={invite}
          brand={sentAs}
          /* Nowhere to exit to: the menu hides the way out in this mode, and
             this is the fallback if anything ever calls it anyway. */
          onExit={() => undefined}
        />
        {sentAs && <PoweredBy />}
      </>
    )
  }

  /* One person's Business ID, on the phone, from the directory. */
  if (viewEntryId) {
    const backToList = () => {
      setViewEntryId(null)
      setFirmScreen('firm-candidates')
      setFirmView(true)
    }
    if (entryMissing) {
      return (
        <div className="page">
          <main className="content">
            <button className="settings-back" type="button" onClick={backToList}>
              ‹ Back to the Directory
            </button>
            <h1 className="page-title">No sitting by that name</h1>
            <p className="adir-note">
              It may have been answered on a device that never reached the directory, or the link
              may be from an older run of the demo.
            </p>
          </main>
        </div>
      )
    }
    if (!viewEntry) {
      return (
        <div className="page">
          <main className="content">
            <h1 className="page-title">Reading their answers…</h1>
          </main>
        </div>
      )
    }
    return (
      <>
        {/* Their sitting, read back on the journey — the adventures they took,
            finished as they finished them, their Business ID and their team —
            as the phone they answer on now shows it. */}
        <AdvisorSelfScreen
          key={`self-view-${viewEntry.id}${viewEntryPhone ? '-phone' : ''}`}
          rich
          mode="view"
          phone={viewEntryPhone}
          entry={viewEntry}
          brand={brand}
          onExit={backToList}
          onBackToProfile={viewEntryPhone ? () => backToProfile(`#/advisors/${viewEntry.id}`) : undefined}
        />
        {brand && <PoweredBy />}
      </>
    )
  }

  const dashActive = firmView ? firmScreen : screen
  const goDashTab = (t: DashTab) => {
    if (t.firm) {
      setFirmScreen(t.id as FirmScreen)
      setCandidateOpen(false)
      setCandidateAnalyticsOlder(false)
      setFirmView(true)
    } else {
      setScreen(t.id as Screen)
      setProspectAnalyticsOpen(false)
      setFirmView(false)
    }
    scrollPageToTop()
  }
  const dashNav = (
    <nav className="tabs slide-nav" ref={dashInd.ref}>
      {dashInd.box && (
        <span
          className="slide-ind slide-ind-underline"
          style={{
            transform: `translateX(${dashInd.box.left}px)`,
            width: dashInd.box.width,
          }}
        />
      )}
      {dashTabs.map((t) => (
        <button
          key={t.id}
          className={`tab ${dashActive === t.id ? 'tab-active' : ''}`}
          type="button"
          data-active={dashActive === t.id}
          onClick={() => goDashTab(t)}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
      <TabMenu
        label="Analytics"
        icon={<ChartIcon color="currentColor" />}
        items={analyticsTabs}
        active={dashActive}
        onPick={goDashTab}
      />
    </nav>
  )

  /* The adoption demo is a page of its own: the demo bar, this app on the
     left, the notes on the right. It is handed the product's real pieces —
     the tab bar above, the empty dashboard, the prospects table, the compose
     window — so what it shows is the product, not a drawing of it. */
  if (adoptionOpen) {
    return (
      <AdoptionDemo
        step={adoptionStep}
        onStep={(id) => {
          /* A step is a place in the demo, not a page: the address follows
             it without a history entry for each one. */
          routeFromAddress.current = true
          setAdoptionStep(id)
        }}
        onExit={() => {
          setAdoptionOpen(false)
          setAdoptionStep(null)
        }}
        kit={{ tabs: dashNav, EmptyScreen, ProspectsScreen, InviteCompose, InviteModal, PoweredBy }}
      />
    )
  }

  return (
    <div
      className={`page ${brand ? 'brand-client' : ''}`}
      style={
        brand ? ({ '--brand-bar': brand.primary } as CSSProperties) : undefined
      }
    >
      {/* The product's own bar. Shared, because a page that lives outside this
          shell — the report opened from the advisors directory — has to be able
          to wear the same one. */}
      <TopBar
        logo={brand ? brand.logo : undefined}
        cobrand={cobrandLayout}
        sub={adminView ? 'ADMIN' : apiStoreOpen ? 'API STORE' : 'ADVISOR'}
        inSettings={settingsOpen}
        onDashboard={() => {
          setSettingsOpen(false)
          scrollPageToTop()
        }}
        onSettings={() => {
          setSettingsOpen(true)
          setApiStoreOpen(false)
          setSegmentationOpen(false)
          setClientExpOpen(false)
          setClientMobileOpen(false)
          setLandingOpen(false)
          setAdminView(false)
          setFirmView(false)
        }}
        onApiStore={() => {
          setApiStoreOpen(true)
          setApiProduct(null)
          setSettingsOpen(false)
          setSegmentationOpen(false)
          setClientExpOpen(false)
          setClientMobileOpen(false)
          setLandingOpen(false)
          setAdminView(false)
          setFirmView(false)
        }}
        /* Only over the three tables, with nobody's page open: a profile or
           the family's page covers the table, so emptying it would change
           nothing you can see. */
        /* Empty State: the empty dashboard a new advisor meets, with
           Intercom over it, step by step (the adoption demo). The demo's own
           burger has the same switch, on, to leave it. */
        emptyState={false}
        onEmptyState={(on) => {
          if (!on) return
          setAdoptionStep(null)
          setAdoptionOpen(true)
          setScreen('prospects')
          setProfileProspect(null)
          setProfileClient(null)
          setHouseholdOpen(false)
          setCandidateOpen(false)
          setSettingsOpen(false)
          setApiStoreOpen(false)
          setSegmentationOpen(false)
          setAdminView(false)
          setFirmView(false)
        }}
      />

      {firmView ? (
        candidateOpen ? (
          <main className="content content-profile">
            <AdvisorProfileScreen
              onBack={() => setCandidateOpen(false)}
              joined={!!joinedMarks[candidate.name]}
              onJoin={() =>
                setJoinTarget({
                  key: candidate.name,
                  name: candidate.name,
                  aum: candidates.find((c) => c.name === candidate.name)?.aum || null,
                  entryId: null,
                  token: null,
                })
              }
              onOpenExperience={() => openExperience('#/advisor-mobile')}
            />
          </main>
        ) : (
          <main className="content">
            {/* The firm's own tab bar. It replaces the advisor's rather than
                extending it — the two products never share navigation. */}
            {dashNav}

            {firmScreen === 'firm-candidates' && (
              <FirmCandidatesScreen
                onOpenProfile={() => setCandidateOpen(true)}
                onOpenEntry={(id) => {
                  setFirmView(false)
                  setViewEntryId(id)
                }}
                onDownload={() => showToast('CSV downloaded')}
                joined={joinedMarks}
                onJoin={(c) => setJoinTarget(joinTargetOf(c))}
                onUnjoin={unjoin}
                onRemoved={() => showToast('Entry removed')}
              />
            )}
            {firmScreen === 'firm-analytics' &&
              (candidateAnalyticsOlder ? (
                <>
                  <button
                    className="settings-back"
                    type="button"
                    onClick={() => setCandidateAnalyticsOlder(false)}
                  >
                    ‹ Back to Candidate Analytics
                  </button>
                  <FirmAnalyticsScreen older />
                </>
              ) : (
                <CandidateAnalyticsScreen
                  onOlderVersion={() => {
                    setCandidateAnalyticsOlder(true)
                    scrollPageToTop()
                  }}
                />
              ))}
          </main>
        )
      ) : householdOpen && family ? (
        <main className="content content-profile">
          <HouseholdScreen
            household={family}
            onBack={() => setHouseholdOpen(false)}
            onOpenMember={(c) => {
              setHouseholdOpen(false)
              setProfileClient(c)
            }}
            /* Off the household, and nowhere else: their row in the book of
               business, their profile and their answers all stay where they
               are. A household of one is not a household, so emptying it back
               to the client alone puts the page back to before there was a
               family at all. */
            onRemoveMember={(name) => {
              setFamily((prev) => {
                if (!prev) return prev
                const members = prev.members.filter((m) => m.name !== name)
                if (members.length < 2) {
                  setHouseholdOpen(false)
                  return null
                }
                return { ...prev, members }
              })
              showToast('Family member removed')
            }}
            onAddMember={openFamilyModal}
            onAction={showToast}
          />
        </main>
      ) : profileClient ? (
        <main className="content content-profile">
          <ClientProfileScreen
            client={profileClient}
            /* The family only on the pages of the people in it: a converted
               prospect has no household yet, and her rail offers to start one. */
            household={
              family && family.members.some((m) => m.name === profileClient.name) ? family : null
            }
            onBack={() => setProfileClient(null)}
            onOpenHousehold={openHousehold}
            onAddMember={openFamilyModal}
            onToast={showToast}
            onOpenExperience={experienceOfClient(profileClient)}
          />
        </main>
      ) : profileProspect ? (
        <main className="content content-profile">
          <ProspectProfileScreen
            prospect={profileProspect}
            onBack={() => setProfileProspect(null)}
            onConvert={(p) => setConvertTarget(p)}
            onToast={showToast}
            onOpenExperience={
              // Sarah is the one prospect with a journey: her own phone.
              profileSlug(profileProspect.name) === 'sarah-mitchell'
                ? () => openExperience('#/client-experience/complete')
                : undefined
            }
          />
        </main>
      ) : directoryOpen ? (
        <main className="content">
          <AdvisorDirectoryScreen
            onOpen={(id) => {
              setDirectoryOpen(false)
              setViewEntryId(id)
            }}
            onRemoved={() => showToast('Entry removed')}
          />
        </main>
      ) : adminView ? (
        <main className="content">
          <AdminScreen />
        </main>
      ) : settingsOpen ? (
        <SettingsScreen />
      ) : segmentationOpen ? (
        <main className="content">
          <button
            className="settings-back"
            type="button"
            onClick={() => setSegmentationOpen(false)}
          >
            ‹ Back to Dashboard
          </button>
          <SegmentationScreen />
        </main>
      ) : apiStoreOpen ? (
        <main className="content">
          <ApiStoreScreen
            productId={apiProduct}
            onOpen={setApiProduct}
            onExit={() => setApiStoreOpen(false)}
          />
        </main>
      ) : (
      <main className="content">
        {dashNav}

        {screen === 'prospects' &&
          (emptyMode ? (
            <>
              {/* Intercom, as a new advisor meets it on this page: its
                  welcome, its tip on Invite, its chat button. */}
              <EmptyIntercom />
              <EmptyScreen
                variant="prospects"
                onCta={() => setEmptyMode(false)}
                onInvite={() => setInviteKind('prospect')}
              />
            </>
          ) : (
            <ProspectsScreen
              hidden={convertedEmails}
              nudged={nudged}
              onConvert={setConvertTarget}
              onResend={setResendTo}
              onDownload={() => showToast('CSV downloaded')}
              onInvite={() => setInviteKind('prospect')}
              onOpenProfile={setProfileProspect}
            />
          ))}
        {screen === 'clients' &&
          (emptyMode ? (
            <EmptyScreen variant="clients" onCta={() => setEmptyMode(false)} />
          ) : (
            <ClientsScreen
              clients={clients}
              onDownload={() => showToast('CSV downloaded')}
              onInvite={() => setInviteKind('client')}
              onOpenProfile={setProfileClient}
              onOpenHousehold={openHousehold}
              onDemote={{ can: (c) => convertedEmails.has(c.email), go: demote }}
            />
          ))}
        {screen === 'analytics' &&
          (emptyMode ? (
            <EmptyScreen variant="analytics" />
          ) : (
            prospectAnalyticsOpen ? (
              <>
                <button
                  className="settings-back"
                  type="button"
                  onClick={() => setProspectAnalyticsOpen(false)}
                >
                  ‹ Back to Prospect Analytics
                </button>
                <AnalyticsScreen older onSegmentation={() => setSegmentationOpen(true)} />
              </>
            ) : (
              <ActivationAnalyticsScreen
                onOlderVersion={() => {
                  setProspectAnalyticsOpen(true)
                  scrollPageToTop()
                }}
                onRemind={(name) => showToast(`Reminder sent to ${name}`)}
              />
            )
          ))}
      </main>
      )}

      {convertTarget && (
        <ConvertModal
          prospect={convertTarget}
          onCancel={() => setConvertTarget(null)}
          onConfirm={confirmConvert}
        />
      )}
      {joinTarget && (
        <JoinModal
          name={joinTarget.name}
          prefill={joinTarget.aum}
          onCancel={() => setJoinTarget(null)}
          onConfirm={confirmJoin}
        />
      )}
      {familyModal && (
        <FamilyModal
          clientName={clientProfile.owner}
          familyName={family ? family.name : null}
          /* The second seat this household is missing, so the demo path is to
             read it and press the button. */
          prefill={
            family
              ? undefined
              : {
                  name: clientProfile.members[1].name,
                  email: 'sebastian.watson@email.com',
                  role: clientProfile.members[1].role,
                }
          }
          onClose={() => setFamilyModal(false)}
          onSubmit={addFamilyMember}
        />
      )}
      {inviteKind && <InviteModal initialKind={inviteKind} brand={brand} onClose={() => setInviteKind(null)} />}
      {resendTo && (
        <ResendModal
          prospect={resendTo}
          brand={brand}
          onClose={() => setResendTo(null)}
          onSent={() => setNudged((s) => new Set(s).add(resendTo.email))}
        />
      )}
      <Confetti ref={confettiRef} />
      {/* Under a client's brand the product is still knomee's, and the credit
          says so from every screen rather than only from the tab row of the
          three that have one. */}
      {brand && <PoweredBy />}
    </div>
  )
}
