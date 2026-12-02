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
  /** "of clicks", "of starters", "of completers". */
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
    { key: 'started', label: 'Started Adventures', count: started, rate: pct(started, clicked), of: 'of clicks' },
    { key: 'completed', label: 'Completed Adventures', count: completed, rate: pct(completed, started), of: 'of starters' },
    { key: 'converted', label: 'Converted to Client', count: converted, rate: pct(converted, completed), of: 'of completers' },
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
   fires, how strongly, and the card it makes. Many can fire; four are shown.
   Which four is the selection rule, pickInsights(). The full catalogue, in
   words, is docs/prospect-insight-rules.md: change both together. */

export type Tone = 'plum' | 'grape' | 'bolt' | 'ocean' | 'teal' | 'mist'

export interface SplitPart {
  count: number
  tone: Tone
  label: string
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
  /** The insight line: its bold lead, then the action. */
  lead: string
  action: string
  /** Share of the group the card is about, times the rule's weight. */
  score: number
}

export interface GroupProfile {
  size: number
  /** The cards shown, in order: at most four. */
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
type Fired = Omit<Thread, 'key' | 'topic' | 'score' | 'lead'> & {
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
        { count: uneasy, tone: 'plum', label: 'uneasy' },
        { count: building, tone: 'grape', label: 'building' },
        { count: sure, tone: 'teal', label: 'confident' },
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
        { count: doubt, tone: 'plum', label: 'doubt it' },
        { count: n - doubt - sure, tone: 'mist', label: 'unsure' },
        { count: sure, tone: 'teal', label: 'sure' },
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
      return null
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

/* ── The insight line ────────────────────────────────────────────────────────
   A card's pie says how the group splits; its insight line says what the
   people the card is about have in common that the rest don't. The card's
   subgroup (the uneasy, the doubters, those who want security and family…)
   is set against every other answer Knomee holds: the trait most over-
   represented among them, by at least 10 points and in at least half of
   them (two people or more), becomes the line, and the trait's own action
   follows. "Most of those who are uneasy about money want security and
   family. Open with protecting their family." The line says how many in
   words (all, most, half), never in counts: the pie has the numbers. Where
   nothing stands out (the subgroup is the
   whole group, or good news), the line is the card's finding and its action.
   No two cards use the same trait, and no two cards make the same link from
   either end ("the uneasy doubt advisors" and "the doubters are uneasy"). */

type Fam = Exclude<PurposeFamily, 'Unstated'>

interface Trait {
  id: string
  /** The topic it belongs to: a card never explains itself by its own topic. */
  topics: Topic[]
  test: (p: Prospect) => boolean
  /** A plural predicate: "Most of those who are uneasy {want security and family}". */
  phrase: string
  action: string
  /** A sharper action where the group it is found in says more: keyed by the
      group's own trait (Focus.self). */
  actionFor?: Record<string, string>
}

const answeredLow = (p: Prospect, i: number) => typeof p.confidence?.[i] === 'number' && (p.confidence[i] as number) < LOW

const FAMILY_TRAIT: Record<Fam, { phrase: string; who: string; action: string }> = {
  Protector: { phrase: 'want security and family', who: 'who want security and family', action: 'Ask who depends on them and what they’d want covered if something happened. Protecting those people is what their money is for.' },
  Experiencer: { phrase: 'want to enjoy life now', who: 'who want to enjoy life now', action: 'Ask what they want to do in the next few years and show how the plan pays for it. Enjoying life is what their money is for.' },
  Liberator: { phrase: 'want freedom and choice', who: 'who want freedom and choice', action: 'Ask which choices they want money to buy (working less, moving, retiring early) and plan toward the nearest one.' },
  Contributor: { phrase: 'want to give back', who: 'who want to give back', action: 'Ask which people or causes they want to support, and show how giving fits the plan.' },
  Achiever: { phrase: 'want status', who: 'who want status', action: 'Set milestones they can see and report each one back. Progress they can point to is what moves them.' },
}

const TRAITS: Trait[] = [
  ...(Object.keys(FAMILY_TRAIT) as Fam[]).map((f) => ({
    id: `family-${f}`,
    topics: ['purpose', ...(f === 'Contributor' ? ['giving'] : f === 'Achiever' ? ['status'] : [])] as Topic[],
    test: (p: Prospect) => purposeFamily(p.joy) === f,
    phrase: FAMILY_TRAIT[f].phrase,
    action: FAMILY_TRAIT[f].action,
  })),
  {
    id: 'uneasy',
    topics: ['posture'],
    test: (p) => posture(p.confidence) === 'Uneasy',
    phrase: 'are uneasy about money',
    /* Unease is about not knowing: a plain picture of today answers it
       before a plan asks anything more of them. */
    action: 'Open with their money as it is today (savings, debts, insurance) before any plan. Seeing it laid out eases the worry.',
    actionFor: {
      'family-Protector':
        'Open with what already protects their family (savings, insurance, a will) before any plan. Seeing it laid out eases the worry.',
    },
  },
  { id: 'doubt', topics: ['advisor'], test: (p) => answeredLow(p, ADVISOR), phrase: 'doubt an advisor would help', action: 'Before asking to meet, send one thing from their Financial ID they didn’t know about themselves. It shows what an advisor sees.' },
  { id: 'shaky', topics: ['resilience', 'gap'], test: (p) => answeredLow(p, RESILIENCE), phrase: 'couldn’t weather a setback', action: 'Check their emergency savings and insurance first, so one setback can’t undo the plan.' },
  { id: 'goals', topics: ['goals', 'gap'], test: (p) => answeredLow(p, GOALS), phrase: 'doubt they’ll reach their goals', action: 'Agree on one goal they can reach this year and check in on it. A first win makes the bigger goals feel possible.' },
  { id: 'joy', topics: ['joy', 'permission'], test: (p) => answeredLow(p, JOY_SPEND), phrase: 'rarely spend on joy', action: 'Ask what they’d love to spend on and put it in the plan. Money that is only ever saved feels like a chore.' },
  { id: 'regret', topics: ['regret'], test: (p) => answeredLow(p, NO_REGRET), phrase: 'second-guess their money moves', action: 'Give them a plan with simple rules (how much to save, when to invest, what to leave alone), so each decision is already made.' },
  { id: 'fog', topics: ['vision'], test: (p) => (p.clarity ?? 100) < 40, phrase: 'can’t picture their future yet', action: 'Before any numbers, ask them to describe a good day ten years from now. That picture is what the plan aims at.' },
  { id: 'stuck', topics: ['vision'], test: (p) => (p.clarity ?? 0) >= 70 && (p.intent ?? 100) < 50, phrase: 'see the future but haven’t started', action: 'Turn their picture of the future into one first step with a date, and book a short call to check it’s done.' },
]

/** Who a card is about, and how to name them in a sentence. Null for good
    news, and where the card has no one subgroup. */
interface Focus {
  who: Prospect[]
  label: string
  /** The trait that defines them, so a link is not made twice. */
  self: string
}

function focusOf(ruleId: string, rows: Prospect[], fams: Fam[] = []): Focus[] {
  const by = (label: string, self: string, f: (p: Prospect) => boolean) => [{ who: rows.filter(f), label, self }]
  switch (ruleId) {
    case 'purpose':
      /* Two camps: either can carry the line. */
      return fams.flatMap((fam) => by(FAMILY_TRAIT[fam].who, `family-${fam}`, (p) => purposeFamily(p.joy) === fam))
    case 'giving':
      return by('who want to give back', 'family-Contributor', (p) => !!p.joy?.includes('Philanthropy and giving'))
    case 'status':
      return by('who want status', 'family-Achiever', (p) => !!p.joy?.includes('Status'))
    case 'posture': {
      const uneasy = rows.filter((p) => posture(p.confidence) === 'Uneasy')
      return uneasy.length >= 2
        ? [{ who: uneasy, label: 'who are uneasy about money', self: 'uneasy' }]
        : by('who aren’t yet confident', 'building', (p) => posture(p.confidence) === 'Working on it')
    }
    case 'advisor':
      return by('who doubt an advisor would help', 'doubt', (p) => answeredLow(p, ADVISOR))
    case 'resilience':
      return by('who couldn’t weather a setback', 'shaky', (p) => answeredLow(p, RESILIENCE))
    case 'goals':
      return by('who doubt their goals', 'goals', (p) => answeredLow(p, GOALS))
    case 'joy':
      return by('who rarely spend on joy', 'joy', (p) => answeredLow(p, JOY_SPEND))
    case 'regret':
      return by('who second-guess their money', 'regret', (p) => answeredLow(p, NO_REGRET))
    case 'fog':
      return by('who can’t picture their future', 'fog', (p) => (p.clarity ?? 100) < 40)
    case 'stuck':
      return by('who see the future but haven’t started', 'stuck', (p) => (p.clarity ?? 0) >= 70 && (p.intent ?? 100) < 50)
    default:
      return []
  }
}

/* A link between two traits, the same whichever end it is made from. */
const link = (a: string, b: string) => [a, b].sort().join('|')

/* How much of a group, in words. A line's trait always covers half of it or
   more. */
const much = (k: number, m: number) => (k === m ? 'All' : k * 2 === m ? 'Half' : 'Most')

/* The trait's action, sharpened for the group it was found in where it has
   one. */
const actionOf = (t: Trait, f: Focus) => t.actionFor?.[f.self] ?? t.action

/** The line for one card, or null where nothing stands out. */
function insightLine(
  topic: Topic,
  focuses: Focus[],
  rows: Prospect[],
  used: Set<string>,
): { lead: string; action: string; trait: string; link: string } | null {
  const n = rows.length
  let best: { f: Focus; t: Trait; k: number; lift: number } | null = null
  for (const f of focuses) {
    const m = f.who.length
    if (m < 2 || m >= n) continue
    for (const t of TRAITS) {
      if (t.topics.includes(topic) || used.has(t.id) || used.has(link(f.self, t.id))) continue
      const k = count(f.who, t.test)
      const lift = k / m - count(rows, t.test) / n
      if (k < 2 || k / m < 0.5 || lift < 0.1) continue
      if (!best || lift > best.lift || (lift === best.lift && k > best.k)) best = { f, t, k, lift }
    }
  }
  if (!best) return focuses.length === 2 ? campContrast(focuses, topic, used) : null
  const lead = `${much(best.k, best.f.who.length)} of those ${best.f.label} ${best.t.phrase}.`
  return { lead, action: actionOf(best.t, best.f), trait: best.t.id, link: link(best.f.self, best.t.id) }
}

/* Two camps where neither stands out from the whole: say where they differ
   from each other, if by 25 points or more. "Those who want security and
   family are uneasy far more often than those who want to enjoy life now." */
function campContrast(
  [a, b]: Focus[],
  topic: Topic,
  used: Set<string>,
): { lead: string; action: string; trait: string; link: string } | null {
  if (a.who.length < 2 || b.who.length < 2) return null
  let best: { t: Trait; hi: Focus; lo: Focus; gap: number } | null = null
  for (const t of TRAITS) {
    if (t.topics.includes(topic) || used.has(t.id)) continue
    const ka = count(a.who, t.test)
    const kb = count(b.who, t.test)
    const gap = ka / a.who.length - kb / b.who.length
    const [hi, lo, kh] = gap >= 0 ? [a, b, ka] : [b, a, kb]
    if (kh < 2 || Math.abs(gap) < 0.25) continue
    if (!best || Math.abs(gap) > best.gap) best = { t, hi, lo, gap: Math.abs(gap) }
  }
  if (!best) return null
  const { t, hi, lo } = best
  const phrase = t.phrase.replace(/^are /, 'are ').replace(/ about money$/, '')
  return {
    lead: `Those ${hi.label} ${phrase} far more often than those ${lo.label}.`,
    action: actionOf(t, hi),
    trait: t.id,
    link: link(hi.self, t.id),
  }
}

/** How many cards the row has room for. */
export const SHOWN = 4

/** The selection rule. Every rule runs on the rows in view; each that fires
    scores its share of the group times its weight (times POSITIVE for good
    news). Then:
    1. The purpose card always leads: it answers "who are they?".
    2. One card per topic: the higher score wins its topic.
    3. The rest of the slots go to the highest scores; a tie goes to the
       higher weight, then to the rule listed first.
    4. Fewer than four fire, fewer show. */
export function pickInsights(rows: Prospect[], scope: Scope): { threads: Thread[]; fired: Thread[] } {
  const named = new Set<string>()
  type Ranked = Thread & { weight: number; order: number; good: boolean; fams?: Fam[] }
  const fired: Ranked[] = []
  INSIGHT_RULES.forEach((rule, order) => {
    const f = rule.evaluate(rows, scope, named)
    if (!f) return
    f.names?.forEach((x) => named.add(x))
    const { share: s, tone = 1, names, ...card } = f
    fired.push({
      ...card,
      lead: `${card.headline}.`,
      key: rule.id,
      topic: rule.topic,
      score: s * rule.weight * tone,
      weight: rule.weight,
      order,
      good: tone < 1,
      fams: names,
    })
  })
  const ranked = [...fired].sort((a, b) => b.score - a.score || b.weight - a.weight || a.order - b.order)
  const lead = ranked.find((t) => t.topic === 'purpose')
  const picked: Ranked[] = lead ? [lead] : []
  for (const t of ranked) {
    if (picked.length >= SHOWN) break
    if (picked.some((p) => p.topic === t.topic)) continue
    picked.push(t)
  }
  /* Each shown card's insight line, in order, no trait used twice. */
  const used = new Set<string>()
  const lined = (picked as Ranked[]).map((t) => {
    const line = t.good ? null : insightLine(t.topic, focusOf(t.key, rows, t.fams), rows, used)
    if (!line) return t
    used.add(line.trait)
    used.add(line.link)
    return { ...t, lead: line.lead, action: line.action }
  })
  const strip = ({ weight: _w, order: _o, good: _g, fams: _f, ...t }: Ranked) => t
  return { threads: lined.map(strip), fired: ranked.map(strip) }
}

/** The "Who you're reaching" cards, read off the given rows: the whole scored
    book, or one tier of it. */
export function groupProfile(rows: Prospect[], scope: Scope = 'book'): GroupProfile {
  const scored = rows.filter((p) => p.kq !== null)
  const { threads, fired } = pickInsights(scored, scope)
  return { size: scored.length, threads, fired }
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
