/* The adoption demo's story: its steps, and the copy of what happens in
 * them. Copy is the approved prototype's
 * (docs/adoption-demo/prototype.html), word for word, with two exceptions:
 * product and email buttons are Title Case, per the design system, and no
 * customer is named. Names and numbers are examples.
 */

export type StepId =
  | 'first-login'
  | 'first-send'
  | 'if-day2'
  | 'if-day4'
  | 'if-day7'
  | 'sarah-explores'
  | 'results-land'
  | 'after-meeting'
  | 'habit'

export interface Step {
  id: StepId
  /** The day the notes' timeline files it under. */
  day: string
  title: string
  /** The side path: what happens only if Alex invites no one. */
  branch?: boolean
  what: string
}

export const STEPS: Step[] = [
  {
    id: 'first-login',
    day: 'Day 0',
    title: 'First login',
    what: 'The advisor logs in for the first time. Their dashboard is empty. They get an Intercom banner.',
  },
  {
    id: 'first-send',
    day: 'Day 0',
    title: 'First invite',
    what: 'The advisor invites one person they’re meeting this week.',
  },
  {
    id: 'if-day2',
    day: 'Day 2',
    title: 'No invite yet: email reminder',
    branch: true,
    what: 'The advisor hasn’t invited anyone since Day 0. They get an email reminder.',
  },
  {
    id: 'if-day4',
    day: 'Day 4',
    title: 'Still no invite: one question',
    branch: true,
    what: 'Still no invites. The advisor logs in. They get one question.',
  },
  {
    id: 'if-day7',
    day: 'Day 7',
    title: 'A week, no invite: a Success Manager calls',
    branch: true,
    what: 'A week since the advisor logged in, and still no invites. A Success Manager from Knomee calls them.',
  },
  {
    id: 'sarah-explores',
    day: 'Day 2',
    title: 'Sarah stops halfway',
    what: 'Sarah started the check-in, then got busy.',
  },
  {
    id: 'results-land',
    day: 'Day 3',
    title: 'Sarah finishes',
    what: 'Sarah finished. The advisor needs to know before they meet.',
  },
  {
    id: 'after-meeting',
    day: 'Day 4',
    title: 'How did it go?',
    what: 'The advisor is back. They read Sarah’s playbook yesterday. They get a one-question survey.',
  },
  {
    id: 'habit',
    day: 'Week 3',
    title: 'Making it a habit',
    what: 'Three weeks in. The advisor has invited 4 people, each time because they remembered. Now their CRM sends the check-in, and Knomee feeds what it finds back into the CRM.',
  },
]

export const stepIndex = (id: string | null | undefined) => STEPS.findIndex((s) => s.id === id)

/* ── Emails and alerts ─────────────────────────────────────────────────────
   Emails Alex sends come from his own address. Knomee's own come from
   notifications@knomee.com. Knomee never sends on Alex's behalf. */

export const ALEX = { name: 'Alex Advisor', address: 'alex@acmeadvisors.com', firm: 'Acme Advisors' }
export const KNOMEE = { name: 'Knomee', address: 'notifications@knomee.com' }

/** The note Alex sends with his first invite. {first} is the person's first name. */
export const NOTE_TEXT =
  'Hi {first},\n\nI’m looking forward to meeting you.\n\nBefore we do, take about 8 minutes for this short check-in. It helps you organize your thoughts and uncover your top three money questions, and you’ll get a personal summary to keep.\n\nWe’ll skip the basic fact-finding and spend our time on the questions and goals that matter most to you.'

export interface DemoEmail {
  /** The window's title: whose inbox it lands in. */
  head: string
  from: string
  org: string
  /** Who sent it: Alex himself, or Knomee. */
  by: 'alex' | 'knomee'
  to: string
  toEmail: string
  time: string
  subj: string
  full: string
  cta: string
  sign: string
}

/** Day 2, if Alex has invited no one: Knomee's reminder, in his inbox. */
export const REMINDER: DemoEmail = {
  head: 'Alex’s inbox',
  from: KNOMEE.name,
  org: KNOMEE.address,
  by: 'knomee',
  to: ALEX.name,
  toEmail: ALEX.address,
  time: 'Wed, Dec 2, 9:00 AM',
  subj: 'Meeting a prospect this week?',
  full: 'Hi Alex,\n\nIf you’re meeting a prospect this week, send them a Knomee check-in first. They spend about 8 minutes on it, and before you meet you’ll see their goals, their worries, and the questions they want to ask you.',
  cta: 'Invite a Prospect',
  sign: 'The Knomee team',
}

/** Day 4's one question, and its four answers. */
export const ASK_QUESTION = 'What would help you send your first invite?'
export const ASK = [
  'See the email before it goes out',
  'Talk it through with someone',
  'I have no meetings coming up',
  'Something else',
]

/** Day 2: Alex's nudge to Sarah, as his draft starts. */
export const NUDGE = {
  subject: 'Your check-in',
  message:
    'Hi {{First Name}},\n\nI saw you started the check-in. It takes about 4 more minutes to finish, and I’d love to see your answers before we meet on Friday.',
  cta: 'Finish My Check-In',
  signoff: 'Alex',
}

/** Day 4: Intercom's survey, after Alex read Sarah's playbook. */
export const SURVEY_QUESTION = 'Did Knomee help with Sarah?'
export const SURVEY = ['Yes', 'A little', 'No']

/** Week 3: Sarah's record in Alex's CRM. The CRM booked her first meeting
    and sent its confirmation with the Knomee check-in in it; once Knomee is
    connected, her finished check-in lands on the record. Her name, scores and
    questions are the product's own (data/prospects.ts, data/financialId.ts). */
export const CRM_RECORD = {
  booked: 'Mon, Nov 30, 9:00 AM',
  sent: 'Mon, Nov 30, 9:01 AM',
  meeting: 'Fri, Dec 4 · 2:00 PM',
  finished: 'Thu, Dec 3, 4:40 PM',
}

/** Week 3: the nudge for someone who was invited and has not started. */
export const NUDGE_INVITED = {
  subject: 'Your check-in',
  message:
    'Hi {{First Name}},\n\nA quick reminder about the check-in I sent. It takes about 8 minutes, and I’d love to see your answers before we meet.',
  cta: 'Start My Check-In',
  signoff: 'Alex',
}

/** Week 3: the insights banner's nudge to every Incomplete Profile at once,
    some started, some only invited: words true for each. Each gets their own
    email, their own first name in it. */
export const NUDGE_ALL = {
  subject: 'Your check-in',
  message:
    'Hi {{First Name}},\n\nA quick reminder about the check-in I sent. It only takes a few minutes, and your link picks up where you left off.',
  cta: 'Finish My Check-In',
  signoff: 'Alex',
}

/** Names in a line: "Priya", "Priya and Sam", "Priya, Sam and Jo". */
export const andList = (xs: string[]) =>
  xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`

export const firstName = (n: string) => String(n || '').trim().split(/\s+/)[0] || 'there'
