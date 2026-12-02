// My Prospects' Actionable Insights: the prospects as a GROUP. Each person's
// reading and next step is the table's job; this answers what only the whole
// book can: how the advisor's invitations are doing, who they are reaching,
// and how that compares with everyone on Knomee.
//
// Nothing here repeats Top Line Metrics (KQ, the count, the tier split) or a
// table column (KQ, Intent, Clarity, Receptivity, Top Action). Every number is
// computed from the prospect rows and their own answers, never typed, so the
// sentences stay true when the rows change. The only typed figures are the two
// link counts below, which Knomee cannot read off a row; the Knomee-wide
// figures are read from evidence.ts and analytics.ts, never retyped.
//
// Copy is kept short on purpose: a bold finding and a few words of action.
// Anything a bar or a number already shows is not said again in a sentence.

import { prospects, type Prospect } from './prospects'
import { modelClusters, outcomes } from './analytics'
import { evidence, evidenceMeta } from './evidence'
import { posture, purposeFamily, type Posture, type PurposeFamily } from './prospectSegments'

/* ── How your invitations are doing ──────────────────────────────────────────
   Clicked your link → Started an Adventure → Completed → Converted.

   Nobody has a row until they leave an email, so a click and a start are link
   counts, not rows: placeholders until the link's own tracking is live. Every
   unfinished row in the table started, so `started` has to cover them.
   Completed is everyone with a KQ still in the table plus everyone already
   converted, and converted is the same 12 Prospect Analytics reports, plus
   whoever the advisor converts this session. */
export const linkActivity = { clicked: 68, started: 54 }

export type StepKey = 'clicked' | 'started' | 'completed' | 'converted'

export interface FunnelStep {
  key: StepKey
  label: string
  count: number
  /** Share of the step before it, as a whole percent; none on the first. */
  rate?: number
  /** Who the step before it was, for the pill's tip: "54 of 68 who
      clicked". */
  of?: string
}

export interface Leak {
  /** The step that loses the people. */
  at: StepKey
  lost: number
  headline: string
  action: string
}

const pct = (k: number, n: number) => (n ? Math.round((k / n) * 100) : 0)

export function invitationFunnel(convertedNow = 0): { steps: FunnelStep[]; leak: Leak | null } {
  const scored = prospects.filter((p) => p.kq !== null).length
  const unfinished = prospects.filter((p) => p.kq === null).length
  const converted = outcomes.converted + convertedNow
  const completed = scored + outcomes.converted
  const started = Math.max(linkActivity.started, completed + unfinished)
  const clicked = Math.max(linkActivity.clicked, started)
  return funnelOf(clicked, started, completed, converted)
}

/** Another book's funnel, from its rows alone (the adoption demo's, which
    changes step by step): whoever has more than an invite clicked and
    started, whoever has a KQ completed, nobody converted yet. */
export function bookFunnel(rows: Prospect[]): { steps: FunnelStep[]; leak: Leak | null } {
  const clicked = rows.filter((p) => p.kq !== null || p.signUpLabel !== 'Invited').length
  const completed = rows.filter((p) => p.kq !== null).length
  return funnelOf(clicked, clicked, completed, 0)
}

function funnelOf(
  clicked: number,
  started: number,
  completed: number,
  converted: number,
): { steps: FunnelStep[]; leak: Leak | null } {
  const steps: FunnelStep[] = [
    { key: 'clicked', label: 'Clicked your link', count: clicked },
    { key: 'started', label: 'Started Adventures', count: started, rate: pct(started, clicked), of: 'who clicked' },
    { key: 'completed', label: 'Completed Adventures', count: completed, rate: pct(completed, started), of: 'who started' },
    { key: 'converted', label: 'Converted to Client', count: converted, rate: pct(converted, completed), of: 'who completed' },
  ]

  /* Only the two steps where people walk away can leak. Not converting yet is
     not a drop: those people are still in the table, still prospects. */
  const beforeStart = clicked - started
  const midway = started - completed
  let leak: Leak | null = null
  if (beforeStart > 0 && beforeStart / clicked >= midway / started) {
    leak = {
      at: 'started',
      lost: beforeStart,
      headline: `${beforeStart} opened your link but never started.`,
      action: 'Make the invite warmer: say what they get at the end, their own Financial ID, and that it takes a few minutes.',
    }
  } else if (midway > 0) {
    leak = {
      at: 'completed',
      lost: midway,
      headline: `${midway} stopped part-way through.`,
      action: 'Resend the link to the Incomplete Profiles below: it takes them back to where they stopped.',
    }
  }
  return { steps, leak }
}

/* ── Who you're reaching: the insight rules ──────────────────────────────────
   Only what Knomee asks: why money matters to them (Financial Joy), how they
   feel about it (the Confidence adventure's six sliders), and how clearly
   they see the future and how close they are to acting (Future You's Clarity,
   the Goals adventure's Intent).

   Every insight is a RULE in INSIGHT_RULES below: what it reads, when it
   fires, how strongly, and the card it makes. Many can fire; two are shown,
   always the same two: Confidence with money and Belief an advisor would help
   (pickInsights()). The full catalogue, in
   words, is docs/prospect-insight-rules.md: change both together. */

export type Tone = 'plum' | 'grape' | 'bolt' | 'ocean' | 'teal' | 'mist'

export interface SplitPart {
  count: number
  tone: Tone
  label: string
  /** Where the part sits on the mood ramp (1 worst, 3 middle, 5 best), for a
      split that runs from bad to good: its pie slice then takes the mood's
      colour and face, as the Client Confidence pie does. */
  mood?: 1 | 3 | 5
}

/** One card's subject. At most one card per topic is shown. */
export type Topic =
  | 'purpose'
  | 'giving'
  | 'status'
  | 'posture'
  | 'advisor'
  | 'resilience'
  | 'goals'
  | 'gap'
  | 'permission'
  | 'joy'
  | 'regret'
  | 'vision'

/** What each card measures: its title. A card's title names the measure;
    its finding is in the split and the action, not in the title. */
export const TOPIC_TITLE: Record<Topic, string> = {
  purpose: 'What their money is for',
  giving: 'Wanting to give back',
  status: 'Wanting status',
  posture: 'Confidence with money',
  advisor: 'Belief an advisor would help',
  resilience: 'Ability to weather a setback',
  goals: 'Confidence in reaching their goals',
  gap: 'Goal confidence vs. today’s',
  permission: 'Permission to enjoy their money',
  joy: 'Spending on what brings joy',
  regret: 'Confidence in their money decisions',
  vision: 'Clarity about their future',
}

export interface Thread {
  /** The rule that made it. */
  key: string
  topic: Topic
  headline: string
  split: SplitPart[]
  /** The split in numbers. */
  detail: string
  action: string
  /** Share of the group the card is about, times the rule's weight. */
  score: number
}

export interface GroupProfile {
  size: number
  /** The cards shown, in order: Confidence with money, then Belief an
      advisor would help. */
  threads: Thread[]
  /** Every rule that fired, best first, shown or not. */
  fired: Thread[]
}

/* The opening question for each family: what to ask someone whose money is
   for this. */
const ASK: Record<Exclude<PurposeFamily, 'Unstated'>, string> = {
  Protector: 'ask who depends on them and what they’d want covered if something happened',
  Experiencer: 'ask what they want to do in the next few years: trips, a home, time off',
  Liberator: 'ask which choices they want money to buy: working less, moving, retiring early',
  Contributor: 'ask which people or causes they want to support',
  Achiever: 'ask which milestone would mean they’ve made it',
}

/* What each Model B family wants money for, in the words a person would use. */
const WANTS: Record<Exclude<PurposeFamily, 'Unstated'>, string> = {
  Protector: 'security and family',
  Experiencer: 'enjoying life now',
  Liberator: 'freedom and choice',
  Contributor: 'giving back',
  Achiever: 'status and recognition',
}
const FAMILY_TONE: Record<Exclude<PurposeFamily, 'Unstated'>, Tone> = {
  Protector: 'plum',
  Experiencer: 'grape',
  Liberator: 'ocean',
  Achiever: 'bolt',
  Contributor: 'teal',
}

/* The Confidence adventure's sliders, 0–100, in its order (prospects.ts). */
const CONDITION = 0
const RESILIENCE = 1
const GOALS = 2
const JOY_SPEND = 3
const NO_REGRET = 4
const ADVISOR = 5
/* Under halfway reads as a no; 70 and up as a clear yes. The tension rules
   use the engine's own cuts on its 1–5 scale: 4 and up is 75+, 3 and under
   is 50 and under (segmentation.ts, Model D). */
const LOW = 50
const HIGH = 70
const ENGINE_HIGH = 75
const ENGINE_LOW = 50

/** "1 in 3", "Half", "2 in 3", "All", or a percent, whichever is true to
    within a few points; in a group under ten, a word ("Most", "Some",
    "One"), never the count. `one` is set where the verb that follows is
    singular. */
function share(k: number, n: number): { text: string; one: boolean } {
  if (k === n) return { text: 'All', one: false }
  /* A small group in words, never "3 of 5": the pie beside it has the
     counts. */
  if (n < 10) {
    if (k === 1) return { text: 'One', one: true }
    return { text: k * 2 === n ? 'Half' : k * 2 > n ? 'Most' : 'Some', one: false }
  }
  const r = k / n
  if (Math.abs(r - 0.5) <= 0.04) return { text: 'Half', one: false }
  for (const m of [3, 4, 5, 6, 8]) if (Math.abs(r - 1 / m) <= 0.03) return { text: `1 in ${m}`, one: true }
  if (Math.abs(r - 2 / 3) <= 0.03) return { text: '2 in 3', one: false }
  if (Math.abs(r - 3 / 4) <= 0.03) return { text: '3 in 4', one: false }
  return { text: `${Math.round(r * 100)}%`, one: false }
}
/* "1 in 3 doubts", "Half doubt". */
const says = (k: number, n: number, one: string, many: string) => {
  const s = share(k, n)
  return `${s.text} ${s.one ? one : many}`
}

/* A part of a small group is said as a count, of a larger one as a percent. */
const part = (k: number, n: number) => (n < 10 ? `${k}` : `${pct(k, n)}%`)

/* The whole book, or one tier of it. Invitations go out before anyone has a
   tier, so advice about the invite is only given for the whole book; a tier
   gets advice for the conversation. */
type Scope = 'book' | 'tier'

const count = <T,>(xs: T[], f: (x: T) => boolean) => xs.filter(f).length
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
/* "14 uneasy · 20 still building", leaving out the empty parts. */
const counts = (parts: SplitPart[]) => parts.map((p) => `${p.count} ${p.label}`).join(' · ')
const splitOf = (parts: SplitPart[]) => parts.filter((p) => p.count > 0)

/* The rows that answered every slider a rule reads: an unanswered slider is
   never read as a low one. */
const answered = (rows: Prospect[], ...idx: number[]) =>
  rows.filter((p) => idx.every((i) => typeof p.confidence?.[i] === 'number'))
const at = (p: Prospect, i: number) => p.confidence?.[i] as number

/* A positive finding (nobody doubts, all could) is worth less than a problem
   of the same size: there is less to do about it. */
const POSITIVE = 0.8

/** What a rule hands back when it fires. */
type Fired = Omit<Thread, 'key' | 'topic' | 'score'> & {
  /** Share of the group the card is about, 0–1. */
  share: number
  /** 1 for a problem; POSITIVE for good news. */
  tone?: number
  /** The families the card names, so another card does not name them again. */
  names?: Exclude<PurposeFamily, 'Unstated'>[]
}

export interface InsightRule {
  id: string
  topic: Topic
  /** How much this kind of finding moves the advisor's next step, 0–1. */
  weight: number
  /** The least share of the group it needs, and at least two people. */
  min: number
  evaluate: (rows: Prospect[], scope: Scope, named: Set<string>) => Fired | null
}

/* A rule about some of the group fires only on two people or more, and on at
   least its share: one person on their own is the table's business. */
const enough = (k: number, n: number, min: number) => k >= 2 && k / n >= min

export const INSIGHT_RULES: InsightRule[] = [
  /* ── Financial Joy ── */
  {
    id: 'purpose',
    topic: 'purpose',
    weight: 1,
    min: 0,
    evaluate: (rows, scope) => {
      const fams = rows
        .map((p) => purposeFamily(p.joy))
        .filter((f): f is Exclude<PurposeFamily, 'Unstated'> => f !== 'Unstated')
      const n = fams.length
      if (n < 2) return null
      const ranked = (Object.keys(WANTS) as Exclude<PurposeFamily, 'Unstated'>[])
        .map((f) => ({ f, k: count(fams, (x) => x === f) }))
        .filter((x) => x.k > 0)
        .sort((a, b) => b.k - a.k)
      const [a, b] = ranked
      const twoCamps = !!b && a.k + b.k >= 0.6 * n && b.k >= 0.7 * a.k && a.k < 0.5 * n
      return {
        share: twoCamps ? (a.k + b.k) / n : a.k / n,
        names: twoCamps ? [a.f, b.f] : [a.f],
        headline:
          a.k === n
            ? `All want money for ${WANTS[a.f]}`
            : twoCamps
              ? `Two camps: ${WANTS[a.f]} vs. ${WANTS[b.f]}`
              : a.k >= 0.45 * n
                ? `${share(a.k, n).text} want money for ${WANTS[a.f]}`
                : `Led by ${WANTS[a.f]}, then ${WANTS[b.f]}`,
        split: ranked.map(({ f, k }) => ({ count: k, tone: FAMILY_TONE[f], label: WANTS[f] })),
        detail: ranked
          .slice(0, 3)
          .map(({ f, k }) => `${part(k, n)} ${WANTS[f]}`)
          .join(' · '),
        action:
          scope === 'book'
            ? twoCamps
              ? `Write two invites, one about ${WANTS[a.f]} and one about ${WANTS[b.f]}. One message for both speaks to neither.`
              : `Put ${WANTS[a.f]} in your invite’s subject line and first sentence: it’s what most of them said money is for.`
            : twoCamps
              ? `Have an opener for each camp. For ${WANTS[a.f]}, ${ASK[a.f]}. For ${WANTS[b.f]}, ${ASK[b.f]}.`
              : `Open on ${WANTS[a.f]}: ${ASK[a.f]}.`,
      }
    },
  },
  {
    id: 'giving',
    topic: 'giving',
    weight: 0.7,
    min: 0.15,
    evaluate: (rows, scope, named) => {
      if (named.has('Contributor')) return null
      const n = rows.length
      const k = count(rows, (p) => !!p.joy?.includes('Philanthropy and giving'))
      if (!enough(k, n, 0.15)) return null
      return {
        share: k / n,
        headline: `${says(k, n, 'wants', 'want')} money to give back`,
        split: splitOf([
          { count: k, tone: 'teal', label: 'picked giving' },
          { count: n - k, tone: 'mist', label: 'didn’t' },
        ]),
        detail: `${k} picked giving`,
        action:
          scope === 'book'
            ? 'Say in your invite that you’ll help them plan what they give, not only what they keep.'
            : 'Ask which people or causes they want to support, and show how giving fits their plan without touching their own security.',
      }
    },
  },
  {
    id: 'status',
    topic: 'status',
    weight: 0.7,
    min: 0.1,
    evaluate: (rows, _scope, named) => {
      if (named.has('Achiever')) return null
      const n = rows.length
      const k = count(rows, (p) => !!p.joy?.includes('Status'))
      if (!enough(k, n, 0.1)) return null
      return {
        share: k / n,
        headline: `${says(k, n, 'wants', 'want')} money for status`,
        split: splitOf([
          { count: k, tone: 'bolt', label: 'picked status' },
          { count: n - k, tone: 'mist', label: 'didn’t' },
        ]),
        detail: `${k} picked status`,
        action: 'Set milestones they can see (a net worth, a paid-off loan, a date) and report each one back. Progress they can point to is what moves them.',
      }
    },
  },

  /* ── Confidence ── */
  {
    id: 'posture',
    topic: 'posture',
    weight: 0.9,
    min: 0,
    evaluate: (rows) => {
      const ps = rows.map((p) => posture(p.confidence)).filter((x): x is Exclude<Posture, 'Unrated'> => x !== 'Unrated')
      const n = ps.length
      if (n < 2) return null
      const uneasy = count(ps, (x) => x === 'Uneasy')
      const building = count(ps, (x) => x === 'Working on it')
      const sure = count(ps, (x) => x === 'Assured')
      const notYet = uneasy + building
      const split = splitOf([
        { count: uneasy, tone: 'plum', label: 'uneasy', mood: 1 },
        { count: building, tone: 'grape', label: 'building', mood: 3 },
        { count: sure, tone: 'teal', label: 'confident', mood: 5 },
      ])
      const good = uneasy === 0 || sure * 2 >= n
      return {
        share: uneasy === n ? 1 : good ? (uneasy === 0 ? 1 : sure / n) : notYet / n,
        tone: good ? POSITIVE : 1,
        headline:
          uneasy === n
            ? 'All are uneasy about money'
            : notYet === n
              ? 'None feel confident with money yet'
              : sure === n
                ? 'All feel confident with money'
                : uneasy === 0
                  ? 'Nobody is uneasy about money'
                  : `${share(notYet, n).text} aren’t confident with money yet`,
        split,
        detail: counts(split),
        action:
          uneasy * 2 >= n
            ? 'Teach the basics before any pitch: a budget, an emergency fund, a plan for debt. They need solid ground first.'
            : notYet * 2 >= n && uneasy > 0
              ? 'Open with their money as it is today (savings, debts, insurance) before any plan. Seeing it laid out eases the worry.'
              : 'Skip the reassurance and bring a plan: concrete next steps, with dates, for the first meeting.',
      }
    },
  },
  {
    id: 'advisor',
    topic: 'advisor',
    weight: 1,
    min: 0.2,
    evaluate: (rows) => {
      const xs = answered(rows, ADVISOR).map((p) => at(p, ADVISOR))
      const n = xs.length
      if (n < 2) return null
      const doubt = count(xs, (v) => v < LOW)
      const sure = count(xs, (v) => v >= HIGH)
      const split = splitOf([
        { count: doubt, tone: 'plum', label: 'doubt it', mood: 1 },
        { count: n - doubt - sure, tone: 'mist', label: 'unsure', mood: 3 },
        { count: sure, tone: 'teal', label: 'sure', mood: 5 },
      ])
      if (doubt === n || enough(doubt, n, 0.2))
        return {
          share: doubt / n,
          headline: doubt === n ? 'None believe an advisor would help' : `${says(doubt, n, 'doubts', 'doubt')} an advisor would help`,
          split,
          detail: counts(split),
          action:
            doubt * 2 >= n
              ? 'Don’t ask to meet yet. Send useful content and one insight from their Financial ID, and let them come to you.'
              : 'Before asking to meet, send one thing from their Financial ID they didn’t know about themselves. It shows what an advisor sees.',
        }
      if (sure / n >= 0.6)
        return {
          share: sure / n,
          tone: POSITIVE,
          headline: doubt === 0 ? (sure === n ? 'All believe an advisor would help' : 'Nobody doubts an advisor would help') : `${share(sure, n).text} are sure an advisor would help`,
          split,
          detail: counts(split),
          action: 'Ask for the meeting now and propose a time: they already believe an advisor helps.',
        }
      /* Neither side leads: most haven't made up their mind. */
      const unsure = n - doubt - sure
      return {
        share: unsure / n,
        headline:
          unsure * 2 > n ? `${says(unsure, n, 'is', 'are')} unsure an advisor would help` : `${share(sure, n).text} are sure an advisor would help`,
        split,
        detail: counts(split),
        action: 'Send one finding from their Financial ID, then ask to meet. Seeing what you see makes up their mind.',
      }
    },
  },
  {
    id: 'resilience',
    topic: 'resilience',
    weight: 0.8,
    min: 0.2,
    evaluate: (rows) => {
      const xs = answered(rows, RESILIENCE).map((p) => at(p, RESILIENCE))
      const n = xs.length
      if (n < 2) return null
      const shaky = count(xs, (v) => v < LOW)
      const split = splitOf([
        { count: shaky, tone: 'plum', label: 'couldn’t' },
        { count: n - shaky, tone: 'mist', label: 'could' },
      ])
      if (shaky === 0)
        return { share: 1, tone: POSITIVE, headline: 'All could weather a setback', split, detail: counts(split), action: 'Skip the safety talk, they feel covered, and go straight to growing toward their goals.' }
      if (!enough(shaky, n, 0.2)) return null
      return {
        share: shaky / n,
        headline: shaky === n ? 'All doubt they’d weather a setback' : `${share(shaky, n).text} couldn’t weather a setback`,
        split,
        detail: counts(split),
        action:
          shaky * 2 >= n
            ? 'Start with an emergency fund, three to six months of expenses, before any other goal.'
            : 'Check their emergency savings and insurance before talking goals, so one setback can’t undo the plan.',
      }
    },
  },
  {
    id: 'goals',
    topic: 'goals',
    weight: 0.8,
    min: 0.2,
    evaluate: (rows) => {
      const xs = answered(rows, GOALS).map((p) => at(p, GOALS))
      const n = xs.length
      const low = count(xs, (v) => v < LOW)
      if (!(low === n && n >= 2) && !enough(low, n, 0.2)) return null
      const split = splitOf([
        { count: low, tone: 'plum', label: 'doubt it' },
        { count: n - low, tone: 'mist', label: 'believe it' },
      ])
      return {
        share: low / n,
        headline: low === n ? 'All doubt they’ll reach their goals' : `${says(low, n, 'doubts', 'doubt')} they’ll reach their goals`,
        split,
        detail: counts(split),
        action: 'Agree on one goal they can reach this year and check in on it. A first win makes the bigger goals feel possible.',
      }
    },
  },
  {
    /* Model D's Confidence Gap: sure of the goal, shaky about today. */
    id: 'gap',
    topic: 'gap',
    weight: 0.85,
    min: 0.15,
    evaluate: (rows) => {
      const asked = answered(rows, GOALS, CONDITION, RESILIENCE)
      const n = asked.length
      const k = count(asked, (p) => at(p, GOALS) >= ENGINE_HIGH && Math.min(at(p, CONDITION), at(p, RESILIENCE)) <= ENGINE_LOW)
      if (!enough(k, n, 0.15)) return null
      return {
        share: k / n,
        headline: share(k, n).one
          ? `${share(k, n).text} believes in their goals but feels shaky today`
          : `${share(k, n).text} believe in their goals but feel shaky today`,
        split: splitOf([
          { count: k, tone: 'plum', label: 'shaky today' },
          { count: n - k, tone: 'mist', label: 'others' },
        ]),
        detail: `${k} of ${n}`,
        action: 'Map the steps from where they are today to the goal they believe in, so that belief carries over to today.',
      }
    },
  },
  {
    /* Model D's Permission Gap: secure, and still not spending on joy. */
    id: 'permission',
    topic: 'permission',
    weight: 0.8,
    min: 0.15,
    evaluate: (rows) => {
      const asked = answered(rows, CONDITION, RESILIENCE, JOY_SPEND)
      const n = asked.length
      const k = count(asked, (p) => Math.min(at(p, CONDITION), at(p, RESILIENCE)) >= ENGINE_HIGH && at(p, JOY_SPEND) <= ENGINE_LOW)
      if (!enough(k, n, 0.15)) return null
      return {
        share: k / n,
        headline: `${says(k, n, 'could', 'could')} enjoy their money but hold back`,
        split: splitOf([
          { count: k, tone: 'grape', label: 'holding back' },
          { count: n - k, tone: 'mist', label: 'others' },
        ]),
        detail: `${k} of ${n}`,
        action: 'Show how much they can spend on joy and still stay on track. They need permission, not more saving.',
      }
    },
  },
  {
    id: 'joy',
    topic: 'joy',
    weight: 0.7,
    min: 0.25,
    evaluate: (rows) => {
      const xs = answered(rows, JOY_SPEND).map((p) => at(p, JOY_SPEND))
      const n = xs.length
      const low = count(xs, (v) => v < LOW)
      if (!enough(low, n, 0.25)) return null
      const split = splitOf([
        { count: low, tone: 'grape', label: 'rarely' },
        { count: n - low, tone: 'mist', label: 'do' },
      ])
      return {
        share: low / n,
        headline: `${says(low, n, 'rarely spends', 'rarely spend')} on what brings joy`,
        split,
        detail: counts(split),
        action: 'Ask what they’d love to spend on and put it in the plan. Money that is only ever saved feels like a chore.',
      }
    },
  },
  {
    /* Model D's Decision Fatigue, read at halfway rather than at the floor. */
    id: 'regret',
    topic: 'regret',
    weight: 0.75,
    min: 0.2,
    evaluate: (rows) => {
      const xs = answered(rows, NO_REGRET).map((p) => at(p, NO_REGRET))
      const n = xs.length
      const low = count(xs, (v) => v < LOW)
      if (!(low === n && n >= 2) && !enough(low, n, 0.2)) return null
      const split = splitOf([
        { count: low, tone: 'plum', label: 'second-guess' },
        { count: n - low, tone: 'mist', label: 'settled' },
      ])
      return {
        share: low / n,
        headline: `${says(low, n, 'second-guesses', 'second-guess')} their money moves`,
        split,
        detail: counts(split),
        action: 'Give them a plan with simple rules (how much to save, when to invest, what to leave alone), so each decision is already made.',
      }
    },
  },

  /* ── Future You (Clarity) × Goals (Intent) ──
     Fixed cuts, not the book's medians: half of any book sits under its own
     median, which would make every one of these fire. */
  {
    id: 'stuck',
    topic: 'vision',
    weight: 0.9,
    min: 0.15,
    evaluate: (rows) => {
      const n = rows.length
      const k = count(rows, (p) => (p.clarity ?? 0) >= 70 && (p.intent ?? 100) < 50)
      if (!enough(k, n, 0.15)) return null
      return {
        share: k / n,
        headline: share(k, n).one
          ? `${share(k, n).text} sees the future but hasn’t started`
          : `${share(k, n).text} see the future but haven’t started`,
        split: splitOf([
          { count: k, tone: 'grape', label: 'stuck' },
          { count: n - k, tone: 'mist', label: 'others' },
        ]),
        detail: `${k} of ${n}`,
        action: 'Turn their picture of the future into one first step with a date, and book a short call to check it’s done.',
      }
    },
  },
  {
    id: 'fog',
    topic: 'vision',
    weight: 0.75,
    min: 0.15,
    evaluate: (rows) => {
      const n = rows.length
      const k = count(rows, (p) => (p.clarity ?? 100) < 40)
      if (!(k === n && n >= 2) && !enough(k, n, 0.15)) return null
      return {
        share: k / n,
        headline: k === n ? 'None can picture their future yet' : `${share(k, n).text} can’t picture their future yet`,
        split: splitOf([
          { count: k, tone: 'plum', label: 'foggy' },
          { count: n - k, tone: 'mist', label: 'clear' },
        ]),
        detail: `${k} of ${n}`,
        action: 'Before any numbers, ask them to describe a good day ten years from now. That picture is what the plan aims at.',
      }
    },
  },
  {
    id: 'mapless',
    topic: 'vision',
    weight: 0.75,
    min: 0.15,
    evaluate: (rows) => {
      const n = rows.length
      const k = count(rows, (p) => (p.intent ?? 0) >= 70 && (p.clarity ?? 100) < 50)
      if (!enough(k, n, 0.15)) return null
      return {
        share: k / n,
        headline: `${says(k, n, 'is', 'are')} moving without a clear goal`,
        split: splitOf([
          { count: k, tone: 'ocean', label: 'no clear goal' },
          { count: n - k, tone: 'mist', label: 'others' },
        ]),
        detail: `${k} of ${n}`,
        action: 'Ask what they’re working toward, then check their plan actually points there.',
      }
    },
  },
]

/** The charts shown, always these two, in this order: how they feel about
    money says where the first conversation starts; whether they believe an
    advisor would help says when to ask for the meeting. */
export const SHOWN_TOPICS: Topic[] = ['posture', 'advisor']

/** The selection rule. Every rule runs on the rows in view (the rest are
    kept in `fired`, ranked: each scores its share of the group times its
    weight, times POSITIVE for good news). The cards shown are SHOWN_TOPICS',
    in that order: a topic's highest score wins it. A topic nobody answered
    shows no card. */
export function pickInsights(rows: Prospect[], scope: Scope): { threads: Thread[]; fired: Thread[] } {
  const named = new Set<string>()
  type Ranked = Thread & { weight: number; order: number }
  const fired: Ranked[] = []
  INSIGHT_RULES.forEach((rule, order) => {
    const f = rule.evaluate(rows, scope, named)
    if (!f) return
    f.names?.forEach((x) => named.add(x))
    const { share: s, tone = 1, names: _names, ...card } = f
    fired.push({ ...card, key: rule.id, topic: rule.topic, score: s * rule.weight * tone, weight: rule.weight, order })
  })
  const ranked = [...fired].sort((a, b) => b.score - a.score || b.weight - a.weight || a.order - b.order)
  const picked = SHOWN_TOPICS.map((topic) => ranked.find((t) => t.topic === topic)).filter(
    (t): t is Ranked => t != null,
  )
  const strip = ({ weight: _w, order: _o, ...t }: Ranked) => t
  return { threads: picked.map(strip), fired: ranked.map(strip) }
}

/** Where an answer sits, worst to best: Uneasy · Building · Confident for
    confidence with money, Doubt it · Unsure · Sure for an advisor's help. */
export type Level = 1 | 3 | 5

/** Confidence with money crossed with belief an advisor would help: how many
    prospects gave each pair, `cells[confidence][belief]`. Only rows that
    answered both. The one pie of Who you're reaching is drawn from it. */
export interface CrossSplit {
  n: number
  cells: Record<Level, Record<Level, number>>
}

export function crossSplit(rows: Prospect[]): CrossSplit {
  const zero = (): Record<Level, number> => ({ 1: 0, 3: 0, 5: 0 })
  const cells: Record<Level, Record<Level, number>> = { 1: zero(), 3: zero(), 5: zero() }
  let n = 0
  for (const p of rows) {
    const ps = posture(p.confidence)
    const v = p.confidence?.[ADVISOR]
    if (ps === 'Unrated' || typeof v !== 'number') continue
    const c: Level = ps === 'Uneasy' ? 1 : ps === 'Working on it' ? 3 : 5
    const b: Level = v < LOW ? 1 : v >= HIGH ? 5 : 3
    cells[c][b] += 1
    n += 1
  }
  return { n, cells }
}

/** The "Who you're reaching" cards, read off the given rows: the whole scored
    book, or one tier of it. */
export function groupProfile(rows: Prospect[], scope: Scope = 'book'): GroupProfile & { cross: CrossSplit } {
  const scored = rows.filter((p) => p.kq !== null)
  const { threads, fired } = pickInsights(scored, scope)
  return { size: scored.length, threads, fired, cross: crossSplit(scored) }
}

/* ── Compared with everyone on Knomee ────────────────────────────────────────
   "Am I reaching the people I meant to?" has no target to score against: what
   an advisor says they enjoy working with (business owners, retirees…) is
   never asked of a prospect. What Knomee can say is how this book differs
   from everyone who takes the same Adventures: the anonymized respondents in
   evidence.ts and analytics.ts. Like for like only: each family's share of the
   book against its share of the 404 Financial Joy respondents, and the
   average of the same three Confidence questions against the 607 who answered
   them. Only the whole book is compared: the respondents have no tiers. */

export interface CompareRow {
  label: string
  /** Bar lengths, 0–1. */
  you: number
  all: number
  youText: string
  allText: string
}

export interface Comparison {
  joy: CompareRow[]
  confidence: CompareRow[]
  finding: string
  action: string | null
  /** Who "everyone" is, for the help tip. */
  basis: string
}

/* A family must sit at least this many points off Knomee's share to be named. */
const FAMILY_GAP = 5
/* And a 1–5 average at least this far off. */
const SCORE_GAP = 0.2

/* The Confidence questions as the respondents were asked them (evidence.ts),
   each with its slider in the app's order. */
const CONFIDENCE_ITEMS = [
  { asked: 'I can achieve my goals', slider: GOALS, label: 'Reaching their goals' },
  { asked: 'I can weather a shock', slider: RESILIENCE, label: 'Weathering a setback' },
  { asked: 'An advisor improves my confidence', slider: ADVISOR, label: 'An advisor would help' },
]

const pctText = (x: number) => (x > 0 && x < 0.01 ? '<1%' : `${Math.round(x * 100)}%`)
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function knomeeComparison(rows: Prospect[] = prospects): Comparison | null {
  const scored = rows.filter((p) => p.kq !== null)

  /* What they want money for: each family's share, here and across Knomee. */
  const model = modelClusters.B
  const fams = scored
    .map((p) => purposeFamily(p.joy))
    .filter((f): f is Exclude<PurposeFamily, 'Unstated'> => f !== 'Unstated')
  const families = (Object.keys(WANTS) as Exclude<PurposeFamily, 'Unstated'>[])
    .map((f) => {
      const knomee = model.segs.find((s) => s.name === f)?.scored
      if (knomee == null || !fams.length) return null
      const you = count(fams, (x) => x === f) / fams.length
      const all = knomee / model.n
      return { f, you, all, gap: (you - all) * 100 }
    })
    .filter((x): x is NonNullable<typeof x> => !!x && Math.abs(x.gap) >= FAMILY_GAP)
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))
    .slice(0, 3)
  const top = Math.max(...families.flatMap((x) => [x.you, x.all]), 0.01)
  const joy: CompareRow[] = families.map(({ f, you, all }) => ({
    label: capFirst(WANTS[f]),
    you: you / top,
    all: all / top,
    youText: pctText(you),
    allText: pctText(all),
  }))

  /* How confident they are: the same questions' averages, on Knomee's 1–5. */
  const card = evidence.find((e) => e.key === 'confidence')
  const items = CONFIDENCE_ITEMS.flatMap((it) => {
    const row = card?.secondary?.rows.find((r) => r.label === it.asked)
    const xs = scored.map((p) => p.confidence?.[it.slider]).filter((v): v is number => typeof v === 'number')
    if (!row || !xs.length) return []
    const all = Number(row.display)
    const you = 1 + mean(xs) / 25
    return [{ ...it, you, all, gap: you - all }]
  })
  const confidence: CompareRow[] = items.map((it) => ({
    label: it.label,
    you: it.you / 5,
    all: it.all / 5,
    youText: it.you.toFixed(1),
    allText: it.all.toFixed(1),
  }))

  if (!joy.length && !confidence.length) return null

  /* One sentence, from the rows above: the biggest shortfall, the biggest
     excess, and confidence only where every question leans the same way. */
  const under = families.find((x) => x.gap < 0)
  const over = families.filter((x) => x.gap > 0).sort((a, b) => b.gap - a.gap)[0]
  const lower = items.length > 0 && items.every((x) => x.gap <= -SCORE_GAP)
  const higher = items.length > 0 && items.every((x) => x.gap >= SCORE_GAP)
  const mix = [under && `fewer want ${WANTS[under.f]}`, over && `more want ${WANTS[over.f]}`].filter(
    (c): c is string => !!c,
  )
  const finding =
    [
      mix.length ? `${capFirst(mix.join(', '))}.` : '',
      lower ? 'Less confident overall.' : higher ? 'More confident overall.' : '',
    ]
      .filter(Boolean)
      .join(' ') || 'Much like everyone on Knomee.'

  const confidenceN = card?.n
  return {
    joy,
    confidence,
    finding,
    action: under ? `Want more of them? Put ${WANTS[under.f]} in your invite’s subject line and first sentence.` : null,
    basis: `Everyone on Knomee: ${model.n} Financial Joy${confidenceN ? ` and ${confidenceN} Confidence` : ''} respondents, anonymized, ${evidenceMeta.period}.`,
  }
}
