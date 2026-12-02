/* What it takes to run the demo's flow in the real dashboard: every task, by
 * who does it, and the steps of the story it serves. Opened from the steps
 * panel (TasksModal) as five pieces of work in order (STREAMS); each piece
 * shows its tasks as short cards (`short`), and a card opens its details.
 * The flow's own copy is in steps.ts and intercom.tsx; the prototype's notes
 * on each step (docs/adoption-demo/prototype.html) are where the Intercom
 * message types come from.
 */

import type { StepId } from './steps'

export type Owner = 'dev' | 'intercom' | 'design' | 'cs' | 'product' | 'firm'

export const OWNERS: { id: Owner; label: string; role: string }[] = [
  { id: 'dev', label: 'Dev', role: 'Dashboard, data, integrations' },
  { id: 'intercom', label: 'Intercom', role: 'Messages, audiences, timing' },
  { id: 'design', label: 'Design', role: 'How each piece looks' },
  { id: 'cs', label: 'Customer Success', role: 'Alerts, calls, results' },
  { id: 'product', label: 'Product', role: 'Decisions and sign-off' },
  { id: 'firm', label: 'The Firm', role: 'Approvals, brand, CRM admin' },
]

export interface Task {
  owner: Owner
  /** The card's label on the board: two or three words. */
  short: string
  title: string
  detail: string
  /** A decision still open, not work: its card is dashed. */
  decide?: boolean
  /** The piece of work it belongs to. */
  stream: StreamId
  /** The steps it serves; the whole flow when empty. */
  steps: StepId[]
}

/** Each step, as a task's link to it names it. */
export const STEP_SHORT: Record<StepId, string> = {
  'first-login': 'Day 0 · First login',
  'first-send': 'Day 0 · First invite',
  'if-day2': 'Day 2 · Reminder',
  'if-day4': 'Day 4 · One question',
  'if-day7': 'Day 7 · Call',
  'sarah-explores': 'Day 2 · Stops halfway',
  'results-land': 'Day 3 · Finishes',
  'after-meeting': 'Day 4 · How did it go?',
  habit: 'Week 3 · Habit',
}

/** The work, as five pieces in the order they happen. What the modal shows
    first: a title and what it gets you; its tasks open under it. */
export type StreamId = 'agree' | 'connect' | 'build' | 'messages' | 'run'

export const STREAMS: { id: StreamId; title: string; outcome: string }[] = [
  { id: 'agree', title: 'Agree the basics', outcome: 'Three open questions settled before anyone builds.' },
  { id: 'connect', title: 'Connect Intercom', outcome: 'Intercom sees what each advisor has done.' },
  { id: 'build', title: 'Build what’s missing', outcome: 'Email invites, Nudge and CRM sync in the product.' },
  { id: 'messages', title: 'Set up the messages', outcome: 'Seven messages, from first login to week 3.' },
  { id: 'run', title: 'Run the pilot', outcome: 'A person behind every alert and call.' },
]

export const TASKS: Task[] = [
  /* ── Dev ── */
  {
    owner: 'dev',
    short: 'Install Intercom',
    stream: 'connect',
    title: 'Install Intercom in the dashboard',
    detail: 'Load the Messenger for signed-in advisors only, with identity verification. Never on prospect pages.',
    steps: [],
  },
  {
    owner: 'dev',
    short: 'Advisor data',
    stream: 'connect',
    title: 'Send advisor data to Intercom',
    detail:
      'Firm, first login, invites sent, last invite date, check-ins started and finished, playbooks opened, CRM connected. Advisor data only.',
    steps: [],
  },
  {
    owner: 'dev',
    short: 'Event tracking',
    stream: 'connect',
    title: 'Track the flow’s events',
    detail:
      'Invite sent, check-in started, check-in finished, playbook opened, nudge sent, survey answered, CRM connected. Every message’s audience and goal reads them.',
    steps: [],
  },
  {
    owner: 'dev',
    short: 'Tooltip anchors',
    stream: 'connect',
    title: 'Stable anchors for tooltips',
    detail: 'A data-intercom-target on the Invite button and on each name in the Prospects table, so tooltips survive redesigns.',
    steps: ['first-send', 'results-land'],
  },
  {
    owner: 'dev',
    short: 'Links to Invite',
    stream: 'connect',
    title: 'Links that open the Invite window',
    detail: 'A URL that opens Invite on its Link or Email tab, for the banner, the emails and the survey buttons to point at.',
    steps: ['first-login', 'if-day2', 'if-day4', 'after-meeting'],
  },
  {
    owner: 'dev',
    short: 'Email tab',
    stream: 'build',
    title: 'Email tab in the Invite window',
    detail:
      'Write and send the invite from the dashboard in the advisor’s name, replies to their address. The product has Link and QR Code only today.',
    steps: ['first-send', 'if-day4'],
  },
  {
    owner: 'dev',
    short: 'Nudge',
    stream: 'build',
    title: 'Nudge on incomplete prospects',
    detail:
      'A Nudge on every Started or Invited row and at the end of Actionable Insights’ drop-off banner. It opens a prefilled email; the row then reads Nudged today.',
    steps: ['sarah-explores', 'habit'],
  },
  {
    owner: 'dev',
    short: 'Prospect reminder',
    stream: 'build',
    title: 'Knomee’s reminder to a stalled prospect',
    detail:
      'The morning after a prospect stops, if the advisor hasn’t nudged, Knomee emails them once. A nudge or a finish cancels it. Never two reminders.',
    steps: ['sarah-explores'],
  },
  {
    owner: 'dev',
    short: 'Slack alerts',
    stream: 'build',
    title: 'Alerts to the team’s Slack',
    detail:
      'Post to the firm’s pilot channel: a check-in finished, an advisor asked to talk it through, no invite 7 days after first login, a survey answer.',
    steps: ['if-day4', 'if-day7', 'results-land', 'after-meeting'],
  },
  {
    owner: 'dev',
    short: 'CRM sync',
    stream: 'build',
    title: 'CRM integration',
    detail:
      'Connect from the dashboard. The CRM’s meeting confirmation carries the advisor’s check-in link; a finished check-in writes KQ, tier, questions to bring and a playbook link to the contact, matched by email.',
    steps: ['habit'],
  },

  /* ── Intercom ── */
  {
    owner: 'intercom',
    short: 'Welcome banner',
    stream: 'messages',
    title: 'Welcome banner',
    detail: 'From the firm, on first login, while invites sent is 0. Show Me starts the Invite tooltip. Stops at the first invite.',
    steps: ['first-login'],
  },
  {
    owner: 'intercom',
    short: 'Invite tooltip',
    stream: 'messages',
    title: 'Invite tooltip',
    detail: 'On the Invite button: “Meeting someone this week? Click Invite to add them.”',
    steps: ['first-send'],
  },
  {
    owner: 'intercom',
    short: 'Day 2 email',
    stream: 'messages',
    title: 'Day 2 reminder email',
    detail: 'At 9 AM on day 2 if invites sent is 0: “Meeting a prospect this week?” Its button opens Invite.',
    steps: ['if-day2'],
  },
  {
    owner: 'intercom',
    short: 'Day 4 question',
    stream: 'messages',
    title: 'Day 4 question',
    detail:
      'On login on day 4 if invites sent is still 0: “What would help you send your first invite?” See the email opens Invite on Email; talk it through alerts the team; the other two get a box.',
    steps: ['if-day4'],
  },
  {
    owner: 'intercom',
    short: 'Playbook pointer',
    stream: 'messages',
    title: 'Pointer on a finished prospect',
    detail: 'Next login after a check-in finishes, until a playbook is opened: a tooltip on the name, “Click her name to see her playbook.”',
    steps: ['results-land'],
  },
  {
    owner: 'intercom',
    short: 'Survey',
    stream: 'messages',
    title: '“How did it go?” survey',
    detail:
      'Next login after a playbook is opened: Yes, A little or No, a box for details, then Invite Another Prospect. Answers go to the team.',
    steps: ['after-meeting'],
  },
  {
    owner: 'intercom',
    short: 'CRM post',
    stream: 'messages',
    title: 'CRM post',
    detail: 'In week 3, after 3 or more invites, if no CRM is connected: “Let your CRM send it.” Connect CRM opens the integration.',
    steps: ['habit'],
  },
  {
    owner: 'intercom',
    short: 'Message rules',
    stream: 'messages',
    title: 'Rules across messages',
    detail: 'One message per login. Each stops at its goal. The no-invite path (days 2, 4, 7) stops at the first invite.',
    steps: [],
  },
  {
    owner: 'intercom',
    short: 'Messenger look',
    stream: 'messages',
    title: 'Messenger look',
    detail: 'Brand colour and font where Intercom allows; the firm as sender, with its letter avatar.',
    steps: [],
  },

  /* ── Design ── */
  {
    owner: 'design',
    short: 'Intercom in the DS',
    stream: 'messages',
    title: 'Intercom against the design system',
    detail:
      'Spec the banner, tooltip, surveys and post to the DS: one banner style, the menu’s avatar, pill buttons. List what Intercom can’t match and pick the closest setting.',
    steps: ['first-login', 'first-send', 'if-day4', 'results-land', 'after-meeting', 'habit'],
  },
  {
    owner: 'design',
    short: 'Email tab',
    stream: 'build',
    title: 'Invite window’s Email tab',
    detail: 'The compose window as in the demo: From, To and Subject lines, the body edited in place, Send in the foot, a toast on send.',
    steps: ['first-send'],
  },
  {
    owner: 'design',
    short: 'Nudge',
    stream: 'build',
    title: 'Nudge',
    detail: 'The button, the prefilled email and the Nudged today state, in the table rows and in the insights banner.',
    steps: ['sarah-explores', 'habit'],
  },
  {
    owner: 'design',
    short: 'Knomee emails',
    stream: 'build',
    title: 'Emails from Knomee',
    detail: 'The advisor’s day 2 reminder and the stalled prospect’s reminder, in the toolkit’s email style.',
    steps: ['if-day2', 'sarah-explores'],
  },
  {
    owner: 'design',
    short: 'CRM record',
    stream: 'build',
    title: 'What lands on the CRM record',
    detail: 'Which fields, in what order, and the playbook link, as they read inside each CRM.',
    steps: ['habit'],
  },

  /* ── Customer Success ── */
  {
    owner: 'cs',
    short: 'Pilot channel',
    stream: 'run',
    title: 'Own the pilot channel',
    detail: 'Watch the firm’s pilot channel every day. Every alert gets a reply the same day.',
    steps: ['if-day4', 'if-day7', 'results-land', 'after-meeting'],
  },
  {
    owner: 'cs',
    short: 'Day 7 call',
    stream: 'run',
    title: 'Day 7 call',
    detail: 'Call every advisor with no invite a week after first login.',
    steps: ['if-day7'],
  },
  {
    owner: 'cs',
    short: 'Talk it through',
    stream: 'run',
    title: 'Answer “talk it through”',
    detail: 'Within a day: 15 minutes to send a first invite together.',
    steps: ['if-day4'],
  },
  {
    owner: 'cs',
    short: 'Messenger replies',
    stream: 'run',
    title: 'Answer the Messenger',
    detail: 'Office hours, a reply time, and who covers it.',
    steps: [],
  },
  {
    owner: 'cs',
    short: 'Results for the firm',
    stream: 'run',
    title: 'Results for the firm',
    detail: 'Turn survey answers and details into a monthly summary the firm can see.',
    steps: ['after-meeting'],
  },
  {
    owner: 'cs',
    short: 'CRM setup help',
    stream: 'run',
    title: 'Help connect the CRM',
    detail: 'With the firm’s CRM admin, for each advisor who clicks Connect CRM.',
    steps: ['habit'],
  },

  /* ── Product ── */
  {
    owner: 'product',
    short: 'Copy sign-off',
    stream: 'agree',
    title: 'Sign off every message',
    detail: 'The demo’s copy is the draft. Approve it before it goes into Intercom.',
    steps: [],
  },
  {
    owner: 'product',
    short: 'What Intercom holds?',
    stream: 'agree',
    decide: true,
    title: 'What Intercom may hold',
    detail: 'Advisor data only, or a prospect’s first name too, for the day 3 pointer.',
    steps: ['results-land'],
  },
  {
    owner: 'product',
    short: 'Reminder sender?',
    stream: 'agree',
    decide: true,
    title: 'Where prospect reminders come from',
    detail: 'Knomee’s own email (prospects stay out of Intercom), or Intercom.',
    steps: ['sarah-explores'],
  },
  {
    owner: 'product',
    short: 'Success metrics',
    stream: 'agree',
    title: 'Define success',
    detail: 'Activated: a first invite within 7 days. A habit: 4 invites in 3 weeks. Report both per firm.',
    steps: ['first-send', 'habit'],
  },
  {
    owner: 'product',
    short: 'First CRMs?',
    stream: 'agree',
    decide: true,
    title: 'Pick the first CRMs',
    detail: 'Which CRMs the integration supports first, from the pilot firms’ own.',
    steps: ['habit'],
  },

  /* ── The firm ── */
  {
    owner: 'firm',
    short: 'Approve messages',
    stream: 'agree',
    title: 'Approve messages in its name',
    detail: 'The welcome banner comes from the firm: its name, its letter avatar, its copy.',
    steps: ['first-login'],
  },
  {
    owner: 'firm',
    short: 'Brand',
    stream: 'agree',
    title: 'Brand',
    detail: 'Logo and brand colour, for the top bar and the invite email’s button.',
    steps: ['first-send'],
  },
  {
    owner: 'firm',
    short: 'CRM admin',
    stream: 'agree',
    title: 'Name a CRM admin',
    detail: 'They approve the connection and the fields Knomee writes to contact records.',
    steps: ['habit'],
  },
]
