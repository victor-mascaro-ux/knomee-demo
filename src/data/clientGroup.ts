// My Clients' Actionable Insights: the clients as a GROUP. Each client's
// reading and next step is the table's job (KR, sentiment, Top Action); this
// answers what only the whole book can: how the relationships are moving, what
// is changing in the clients' lives, and which part of the relationship the
// book is weakest on beside everyone on Knomee.
//
// It is the client side's answer to My Prospects' three sections
// (prospectGroup.ts). A prospect is still being won, so that page reads a
// funnel, who the invitations reach, and how fast they convert. A client has
// been won, so the questions become: are they staying (tier movement, where
// the funnel was), what is happening to them that the advisor should act on
// (life events, where the pie was), and what is holding the relationship
// score back (KR drivers against Knomee, where Time to convert was).
//
// Nothing here repeats Top Line Metrics (the KR average, the count, today's
// tier split, the confidence pie, weekly activity) or a table column. Every
// count is read off the client rows; what a row cannot carry (the tier a
// client was in 90 days ago, the life events they logged, their KR's
// dimensions) is drawn from each name, so it holds still whatever else is in
// the book, except where a built-out profile has its own (Emily's and
// Sebastian's). The only typed figures are Knomee's averages (KNOMEE_DIMS).
// All of it is placeholder demo data.

import { baseClients, type Client, type ClientTier } from './clients'
import { clientSnapshot, sebastianSnapshot } from './clientInsights'
import { hasProfile, profileFor } from './memberProfiles'

export type ScoredTier = Exclude<ClientTier, 'incomplete'>
export const SCORED: ScoredTier[] = ['engaged', 'attention', 'reconnect']
export const TIER_NAME: Record<ScoredTier, string> = {
  engaged: 'Engaged',
  attention: 'Attention',
  reconnect: 'Reconnect',
}
const RANK: Record<ScoredTier, number> = { engaged: 0, attention: 1, reconnect: 2 }

/* A number from a seed, the same every time. */
function nameHash(seed: string) {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}
/** 0 to 1, from a seed. */
const unit = (seed: string) => nameHash(seed) / 4294967296

const scoredOf = (rows: Client[]) => rows.filter((c) => c.tier !== 'incomplete' && c.kr != null)
const isBase = (c: Client) => baseClients.some((b) => b.email === c.email)

/* ── 1 · How your relationships are moving ───────────────────────────────────
   Each scored client's tier 90 days ago beside today's. Someone who became a
   client in that time (a converted prospect: isNew, or converted this session)
   was a prospect then. For the rest, the tier then is drawn from the row:

   - a sentiment caution is the earliest sign a relationship is slipping, so
     a cautioned client in Attention was Engaged, and one in Reconnect was in
     Attention;
   - so was a Reconnect client whose mood is 2/5 or lower;
   - otherwise most held their tier, a few came up one (an uncautioned
     Engaged or Attention client, about one in five) and, in Attention, a few
     slipped quietly, without a caution.

   Sebastian Watson's own page says it: set up, then quiet. He was Engaged. */
export type Then = ScoredTier | 'new'
export type Direction = 'up' | 'held' | 'down' | 'new'

export interface Move {
  name: string
  email: string
  from: Then
  to: ScoredTier
  lastSignIn: string
}

export interface Flow {
  from: Then
  to: ScoredTier
  dir: Direction
  people: Move[]
}

export interface TierMoves {
  flows: Flow[]
  then: Record<Then, number>
  now: Record<ScoredTier, number>
  up: number
  down: number
  fresh: number
  /** The biggest flow down a tier, the best next action's. */
  slip: Flow | null
}

const THEN_OVERRIDE: Record<string, Then> = { 'Sebastian Watson': 'engaged' }

export const directionOf = (from: Then, to: ScoredTier): Direction =>
  from === 'new' ? 'new' : RANK[to] < RANK[from] ? 'up' : RANK[to] > RANK[from] ? 'down' : 'held'

function thenTier(c: Client): Then {
  if (c.isNew || !isBase(c)) return 'new'
  if (THEN_OVERRIDE[c.name]) return THEN_OVERRIDE[c.name]
  const r = unit(`then|${c.name}`)
  const lowMood = c.sentiment !== null && c.sentiment <= 2
  switch (c.tier) {
    case 'engaged':
      return !c.warn && r < 0.2 ? 'attention' : 'engaged'
    case 'attention':
      if (c.warn) return 'engaged'
      return r < 0.2 ? 'reconnect' : r > 0.82 ? 'engaged' : 'attention'
    default:
      return c.warn || (lowMood && r < 0.5) ? 'attention' : 'reconnect'
  }
}

export const THEN_ORDER: Then[] = ['new', 'engaged', 'attention', 'reconnect']

export function tierMoves(rows: Client[]): TierMoves {
  const moves: Move[] = scoredOf(rows).map((c) => ({
    name: c.name,
    email: c.email,
    from: thenTier(c),
    to: c.tier as ScoredTier,
    lastSignIn: c.lastSignIn,
  }))
  const flows: Flow[] = []
  for (const from of THEN_ORDER)
    for (const to of SCORED) {
      const people = moves.filter((m) => m.from === from && m.to === to)
      if (people.length) flows.push({ from, to, dir: directionOf(from, to), people })
    }
  const then = { new: 0, engaged: 0, attention: 0, reconnect: 0 } as Record<Then, number>
  const now = { engaged: 0, attention: 0, reconnect: 0 } as Record<ScoredTier, number>
  for (const m of moves) {
    then[m.from] += 1
    now[m.to] += 1
  }
  const sum = (d: Direction) => flows.filter((f) => f.dir === d).reduce((a, f) => a + f.people.length, 0)
  /* The biggest slip; on a tie, the one from the higher tier: an Engaged
     relationship cooling costs the most. */
  const slip =
    flows
      .filter((f) => f.dir === 'down')
      .sort(
        (a, b) =>
          b.people.length - a.people.length || RANK[a.from as ScoredTier] - RANK[b.from as ScoredTier],
      )[0] ?? null
  return { flows, then, now, up: sum('up'), down: sum('down'), fresh: sum('new'), slip }
}

/* ── 2 · What's changing in their lives ──────────────────────────────────────
   The life events the clients logged on Knomee in the last 12 months, by
   kind, and how many of them the advisor has reached out about. A life event
   is a money moment: one play run for everyone who logged the same kind is
   the group's action, where one call is the table's.

   Anyone with a built-out profile brings their own (Emily's five); everyone
   else draws none, one or two from the picker's kinds, weighted the way a
   book of this age skews. Whether the advisor reached out follows the tier:
   an Engaged relationship hears about most of them, a cooled one about few. */
const POOL: { kind: string; weight: number }[] = [
  { kind: 'Retirement', weight: 14 },
  { kind: 'Property purchase', weight: 11 },
  { kind: 'Education', weight: 10 },
  { kind: 'Career change', weight: 8 },
  { kind: 'New baby', weight: 7 },
  { kind: 'Health issues', weight: 7 },
  { kind: 'Inheritance', weight: 6 },
  { kind: 'Relocation', weight: 5 },
  { kind: 'Empty nester', weight: 5 },
  { kind: 'New business', weight: 4 },
  { kind: 'Death of parent(s)', weight: 3 },
]
const REACHED: Record<ScoredTier, number> = { engaged: 0.65, attention: 0.3, reconnect: 0.12 }

export interface EventPerson {
  name: string
  reached: boolean
}
export interface EventCount {
  kind: string
  total: number
  reached: number
  people: EventPerson[]
}
export interface LifeEvents {
  /** Clients in view, and how many of them logged anything. */
  n: number
  logged: number
  /** By kind, most logged first: every kind logged. The pie shows the book's
      top five and folds the rest into Other. */
  counts: EventCount[]
  /** The kind with the most clients not yet reached, the best next action's. */
  gap: EventCount | null
}

function drawnEvents(c: Client): string[] {
  const r = unit(`events|${c.name}`)
  const howMany = r < 0.3 ? 0 : r < 0.78 ? 1 : 2
  const left = [...POOL]
  const out: string[] = []
  for (let i = 0; i < howMany; i++) {
    const total = left.reduce((a, x) => a + x.weight, 0)
    let pick = unit(`event${i}|${c.name}`) * total
    const at = left.findIndex((x) => (pick -= x.weight) < 0)
    out.push(left[at].kind)
    left.splice(at, 1)
  }
  return out
}

function eventsOf(c: Client): string[] {
  if (hasProfile(c.name)) {
    const own = profileFor(c.name).lifeEvents.map((e) => e.kind).filter(Boolean)
    return [...new Set(own)]
  }
  return drawnEvents(c)
}

export function lifeEvents(rows: Client[]): LifeEvents {
  const scored = scoredOf(rows)
  const byKind = new Map<string, EventPerson[]>()
  let logged = 0
  for (const c of scored) {
    const kinds = eventsOf(c)
    if (kinds.length) logged += 1
    for (const kind of kinds) {
      const reached = unit(`reached|${kind}|${c.name}`) < REACHED[c.tier as ScoredTier]
      byKind.set(kind, [...(byKind.get(kind) ?? []), { name: c.name, reached }])
    }
  }
  const counts = [...byKind.entries()]
    .map(([kind, people]) => ({
      kind,
      total: people.length,
      reached: people.filter((p) => p.reached).length,
      people: [...people].sort((a, b) => Number(a.reached) - Number(b.reached) || a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => b.total - a.total || a.kind.localeCompare(b.kind))
  const gap =
    [...counts]
      .filter((e) => e.total - e.reached >= 2)
      .sort((a, b) => b.total - b.reached - (a.total - a.reached) || b.total - a.total)[0] ?? null
  return { n: scored.length, logged, counts, gap }
}

/* What to do for everyone who logged the same kind of event: one play, run
   for all of them. */
export const EVENT_PLAY: Record<string, string> = {
  Retirement: 'Book each a retirement-income review.',
  'Property purchase': 'Talk down payment and mortgage with each before they sign.',
  Education: 'Show each how college fits beside their own retirement.',
  'Career change': 'Review each one’s benefits, 401(k) rollover and emergency fund.',
  'New baby': 'Raise guardianship, insurance and a college fund with each.',
  'Health issues': 'Check each one’s insurance and emergency fund.',
  Inheritance: 'Help each decide what the money is for before it’s spent.',
  Relocation: 'Check taxes, insurance and the budget in each one’s new place.',
  'Empty nester': 'Ask each what this chapter is for: time, travel, downsizing.',
  'New business': 'Help each keep business and personal money apart.',
  'Death of parent(s)': 'Call each, don’t email. The estate paperwork can follow.',
}
/* "who logged a retirement", "who logged a new baby". */
export const EVENT_NOUN: Record<string, string> = {
  Retirement: 'a retirement',
  'Property purchase': 'a property purchase',
  Education: 'an education cost',
  'Career change': 'a career change',
  'New baby': 'a new baby',
  'Health issues': 'a health issue',
  Inheritance: 'an inheritance',
  Relocation: 'a move',
  'Empty nester': 'an empty nest',
  'New business': 'a new business',
  'Death of parent(s)': 'a parent’s death',
}

/* ── 3 · You vs. everyone on Knomee: what drives the KR ──────────────────────
   The KR is the average of its dimensions (clientInsights.ts): Intent,
   Clarity, Reliance, Knomee Activity and, where the client's household is on
   Knomee, Household. Each dimension's average over the clients in view, beside
   everyone's on Knomee. Emily and Sebastian bring their own; everyone else's
   are drawn around their KR, Reliance and Household leaning low and Clarity
   high, the way a book that answered once and asked little since does. */
export type DimKey = 'Intent' | 'Clarity' | 'Reliance' | 'Knomee Activity' | 'Household KR'
export const DIMS: DimKey[] = ['Intent', 'Clarity', 'Reliance', 'Knomee Activity', 'Household KR']
/** The short name each bar wears. */
export const DIM_LABEL: Record<DimKey, string> = {
  Intent: 'Intent',
  Clarity: 'Clarity',
  Reliance: 'Reliance',
  'Knomee Activity': 'Knomee activity',
  'Household KR': 'Household',
}
/** What each asks, from the KR's own cards. */
export const DIM_QUESTION: Record<DimKey, string> = Object.fromEntries(
  clientSnapshot.dimensions.map((d) => [d.key, d.question]),
) as Record<DimKey, string>

const LEAN: Record<DimKey, number> = {
  Intent: 4,
  Clarity: 9,
  Reliance: -8,
  'Knomee Activity': -2,
  'Household KR': -10,
}
/* Everyone on Knomee: every advisor's scored clients, anonymized. Demo
   figures. */
export const KNOMEE_DIMS: Record<DimKey, number> = {
  Intent: 66,
  Clarity: 68,
  Reliance: 63,
  'Knomee Activity': 60,
  'Household KR': 56,
}
export const DIMS_BASIS =
  'Average score of each KR dimension, 0–100. Household counts only clients whose household is on Knomee. Everyone on Knomee: every advisor’s scored clients, anonymized.'

const OWN: Record<string, typeof clientSnapshot> = {
  'Emily Watson': clientSnapshot,
  'Sebastian Watson': sebastianSnapshot,
}

function dimsOf(c: Client): Partial<Record<DimKey, number>> {
  const own = OWN[c.name]
  if (own) return Object.fromEntries(own.dimensions.map((d) => [d.key, d.score]))
  const kr = c.kr ?? 50
  const out: Partial<Record<DimKey, number>> = {}
  for (const k of DIMS) {
    if (k === 'Household KR' && !c.household) continue
    const noise = (unit(`dim|${k}|${c.name}`) * 2 - 1) * 9
    out[k] = Math.max(0, Math.min(100, Math.round(kr + LEAN[k] + noise)))
  }
  return out
}

export interface DimRow {
  key: DimKey
  you: number
  all: number
  /** Clients behind the average. */
  n: number
}
export interface KrDrivers {
  rows: DimRow[]
  /** The dimension furthest below Knomee's, the best next action's; null when
      none is a gap worth acting on. */
  widest: DimRow | null
  /** The household count, for the Household action. */
  households: { with: number; of: number }
}

/* A gap this many points under Knomee's is worth acting on. */
const GAP = 4

export function krDrivers(rows: Client[]): KrDrivers | null {
  const scored = scoredOf(rows)
  if (scored.length < 5) return null
  const all = scored.map(dimsOf)
  const out: DimRow[] = DIMS.flatMap((key) => {
    const xs = all.map((d) => d[key]).filter((v): v is number => typeof v === 'number')
    if (!xs.length) return []
    return [{ key, you: Math.round(xs.reduce((a, b) => a + b, 0) / xs.length), all: KNOMEE_DIMS[key], n: xs.length }]
  })
  const widest =
    [...out].filter((r) => r.all - r.you >= GAP).sort((a, b) => b.all - b.you - (a.all - a.you))[0] ?? null
  return {
    rows: out,
    widest,
    households: { with: scored.filter((c) => c.household).length, of: scored.length },
  }
}

/* What to do about the widest gap. */
export const DIM_ACTION: Record<DimKey, string> = {
  Intent: 'Agree one goal with a date with each client at their next review.',
  Clarity: 'Send Future You to the clients who haven’t pictured their future yet.',
  Reliance: 'Ask each client about one of their goals before they ask you.',
  'Knomee Activity': 'Send each client a monthly check-in: a minute on their phone.',
  'Household KR': 'Invite their partners and families to Knomee.',
}

/** When no dimension trails Knomee's: the group's next step is a referral. */
export const NO_GAP_ACTION =
  'Ask your most involved clients for an introduction: clients this engaged are the ones who refer.'

/* Where Knomee helps with each: the API Store product that puts it on each
   client's record in the advisor's CRM (Knomee feeds the CRM, never stands in
   for it). `none` is the referral's. */
export const DIM_HELP: Record<DimKey | 'none', { product: string; does: string }> = {
  Intent: { product: 'goals', does: 'puts each one’s goals and readiness in your CRM.' },
  Clarity: { product: 'profile', does: 'puts each one’s Financial ID in your CRM.' },
  Reliance: { product: 'engagement', does: 'puts each one’s reliance on you in your CRM.' },
  'Knomee Activity': { product: 'engagement', does: 'puts each one’s activity in your CRM.' },
  'Household KR': { product: 'demographics', does: 'puts each one’s household in your CRM.' },
  none: { product: 'engagement', does: 'tracks who refers whom, in your CRM.' },
}
