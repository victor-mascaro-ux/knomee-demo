# My Prospects · "Who you're reaching" insight rules

The cards under **Who you're reaching** in Actionable Insights are generated
by rules, never typed. Every rule runs on the prospects in view: the whole
book, or the tier picked in the tier bar. Many rules can fire; **two cards
show, always the same two: Confidence with money and Belief an advisor would
help** (the user's call, 2026-12-02).

Code: `INSIGHT_RULES` and `pickInsights()` in `src/data/prospectGroup.ts`.
Change the code and this page together.

## What the rules read

Only what Knomee asks prospects:

| Source | Field | Scale |
|---|---|---|
| Financial Joy | up to 3 ranked picks → purpose family (Model B) | Protector, Experiencer, Liberator, Contributor, Achiever |
| Confidence | 6 sliders: condition, resilience, goal belief, joy spend, no-regret, advisor value | 0–100 |
| Confidence | posture (mean of condition, resilience, goals, no-regret) | Uneasy · Building · Confident |
| Future You | Clarity | 0–100 |
| Goals | Intent | 0–100 |

- **Low** = under 50. **High** = 70 and up.
- The tension rules (Gap, Permission) use the engine's own cuts from Model D:
  4+ of 5 = 75+, 3 or less = 50 or less.
- An unanswered slider never counts as a low one.

## When a rule fires

- It needs **at least 2 people**. One person is the table's business.
- It needs **at least its minimum share** of the group (below).
- Some rules also have a good-news version (marked ✓). It fires when nobody
  has the problem, or most clearly don't.

## The rules

| Rule | Topic | Fires when | Min | Weight | Card (example) | Action |
|---|---|---|---|---|---|---|
| purpose | purpose | always, if 2+ answered Joy | — | 1.0 | "Two camps: security and family vs. enjoying life now" | Book: "Write one invite per camp." Tier: "Have an opener for each camp." |
| giving | giving | picked *Philanthropy and giving* | 15% | 0.7 | "1 in 3 wants money to give back" | Book: "Mention giving in your invite." Tier: "Ask what they'd like to give to." |
| status | status | picked *Status* | 10% | 0.7 | "1 in 8 wants money for status" | "Show progress they can measure." |
| posture | posture | always, if 2+ answered | — | 0.9 | "87% aren't confident with money yet" · ✓ "Nobody is uneasy about money" | "Lead with stability, not growth." / "Educate before you pitch." / ✓ "Skip reassurance; talk next steps." |
| advisor | advisor | always, if 2+ answered | — | 1.0 | "1 in 3 doubts an advisor would help" (20%+ low) · ✓ "Nobody doubts an advisor would help" (60%+ high) · else "Most are unsure an advisor would help" | "Share an insight before asking to meet." / half+: "Build trust before asking to meet." / ✓ "Ask for the meeting." / unsure: "Send one finding, then ask to meet." |
| resilience | resilience | resilience low | 20% | 0.8 | "1 in 4 couldn't weather a setback" · ✓ "All could weather a setback" | "Offer a protection check." / half+: "Start with an emergency fund." / ✓ "Talk growth, not protection." |
| goals | goals | goal belief low | 20% | 0.8 | "1 in 5 doubts they'll reach their goals" | "Start with one goal they can hit soon." |
| gap | gap | goal belief 75+ and condition or resilience 50 or less (Model D *Confidence Gap*) | 15% | 0.85 | "1 in 5 believes in their goals but feels shaky today" | "Show the path from today to the goal." |
| permission | permission | condition and resilience 75+, joy spend 50 or less (Model D *Permission Gap*) | 15% | 0.8 | "1 in 5 could enjoy their money but hold back" | "Give them permission to spend on joy." |
| joy | joy | joy spend low | 25% | 0.7 | "1 in 4 rarely spends on what brings joy" | "Talk about joy, not just security." |
| regret | regret | no-regret low (Model D *Decision Fatigue*, read at halfway) | 20% | 0.75 | "Most second-guess their money moves" | "Hand them a simple plan to follow." |
| stuck | vision | Clarity 70+ and Intent under 50 (Model C *Vivid but Stuck*) | 15% | 0.9 | "1 in 5 sees the future but hasn't started" | "Offer one concrete first step." |
| fog | vision | Clarity under 40 | 15% | 0.75 | "1 in 5 can't picture their future yet" | "Start with a Future You session." |
| mapless | vision | Intent 70+ and Clarity under 50 (Model C *Moving Without a Map*) | 15% | 0.75 | "1 in 5 are moving without a clear goal" | "Help them name the goal first." |

Vision rules use fixed cuts, not the book's medians. Half of any book sits
under its own median, so a median cut would fire every time.

**Book vs. tier.** Advice about the invite (giving, purpose) only shows for
the whole book. Invitations go out before anyone has a tier, so a tier gets
advice for the conversation instead.

## Which two show (the selection rule)

**Since 2026-12-02 (PR after #748) they are one pie.** The user's idea: one
answer makes the slices (mood colours and faces), the other shades each slice
(full colour = the best answer, then two paler steps, even in OKLab so red,
yellow and green step alike). Since PR #751 the shades show only on the
slice being pointed at, a little apart; at rest the pie is the three mood
slices (the user found the always-on shades "polluted"). A
segmented toggle above the pie (Confidence with money · Help from advisor; renamed from "Belief an advisor
would help" by the user) swaps which leads; the insight line is the leading answer's
action. Labels say their question ("Uneasy with money", "Think an advisor
would help"); the pointed-at slice's legend row asks the other question once,
then counts its answers ("Advisor would help? 1 yes · 3 unsure · 10 no", or
"Confidence with money: 3 confident · 8 building · 1 uneasy"). Bare "Uneasy" and "1
sure" left the user asking what they meant.
Data: `crossSplit()` (rows that answered both). The demo book is set so every
slice holds all three shades in both views (three rows' advisor answer set by
hand in prospects.ts).

Always **Confidence with money**, then **Help from advisor**
(`SHOWN_TOPICS`). Both rules fire whenever two or more people answered, so
both cards show; a topic nobody answered shows no card.

- Confidence with money says **where the first conversation starts**: the
  basics, their money as it is today, or a plan.
- Help from advisor says **when to ask for the meeting**: now, or
  after showing what an advisor sees.

Every other rule still runs and is ranked in `fired` (share × weight × 0.8 for
good news), but none is shown.

## The insight line (under each pie)

Since 2026-12-08 the pie card ends on a **best next action** like the funnel's
(see "Every card ends on its best next action" below): the leading answer's
headline in bold, the card's own action (what to do, concretely, and a short
why), then how Knomee helps and where to get it. It never cross-references
other answers ("those who are uneasy also…").

## Not included, and why

- **Comparisons with everyone on Knomee**, but for the pie's two answers.
  Since PR #755 "You vs. everyone on Knomee" shows them; since PR #757 it
  is its own section, side by side with Who you're reaching (one under the
  other on narrow cards), in the same style (titled head, bordered card):
  Confidence with money and Help from advisor, each the pie's people's
  average of 5 over Knomee's (the overall confidence band per question, and
  "An advisor improves my confidence", 4.2). They follow the tier bar like
  the pie; under five people they don't show. The section below the pie
  (what money is for, the three confidence questions, its finding) was
  removed at the user's request. Since PR #758 the card ends in an insight
  line for the widest gap of 0.2 or more (`VS_ACTION`): for the whole book
  about the invite ("Say in your invite what you'd look at first. Yours are
  less sure an advisor helps than most on Knomee."), inside a tier about the
  conversation; under 0.2 both ways, "Keep your invite as it is".
- Pointing at a pie slice or legend row shows its count beside its share:
  "36% (14)" (PieChart `counts`).
- **KQ, Intent, Clarity, Receptivity per person.** These are table columns.
  Intent and Clarity are used only in combination (the vision rules).
- **Outlook concerns and hopes, Future You places and people.** Knomee asks
  them, but they aren't stored on prospect rows yet. Once they are, good
  next rules would be:
  - *Retirement fear*: "running out of money" in top concerns.
  - *Solo future*: Model D *Solo Future*.
  - *Travel dream*: travel among top hopes.

## Card titles

A card is titled by what it measures, not by what it found: the split (a pie)
and the action under it say what was found. One title per topic
(`TOPIC_TITLE` in `src/data/prospectGroup.ts`):

| Topic | Title |
|---|---|
| purpose | What their money is for |
| giving | Wanting to give back |
| status | Wanting status |
| posture | Confidence with money |
| advisor | Help from advisor |
| resilience | Ability to weather a setback |
| goals | Confidence in reaching their goals |
| gap | Goal confidence vs. today's |
| permission | Permission to enjoy their money |
| joy | Spending on what brings joy |
| regret | Confidence in their money decisions |
| vision | Clarity about their future |

Each rule's `headline` still says its finding; the card doesn't show it.

## The (?) modal: "How This Chart Works"

The modal has two parts:

- **Why these two answers:** each chart with the decision it settles. Confidence
  with money: "Where to start: the basics, their money as it is today, or a
  plan." Help from advisor: "When to ask for the meeting: now, or
  after you've shown what you see."
- **For one tier:** click Ready Now, Considering or Nurture in Top Line
  Metrics, and the charts show only that tier's prospects.

When four charts showed (PR #743), it listed each chart's finding and chips
for the rest; both went with the two fixed charts.

Three earlier versions were rejected:

- A rules list.
- An abstract flow with *Strongest* tags.
- A "three parts" breakdown of one chart, called "dumb info".

Each time, every phrase had to say plainly what it means (2026-12-02).

## The funnel: shared and personal links (PR #762)

How your invitations are doing is drawn as a funnel, in a card like the
sections below it, its best next action the card's foot (PR #768). There are four centred
bars, each as wide as its people. A neck narrows from each bar to the next and
says the share that went on, e.g. "79% started", with the people on hover, a
line each (the user's words, PR #769): "54/68 who clicked your link started the
Adventures" and "14/68 who clicked your link didn't start the Adventures".
Started → Completed says "51/54 who started the Adventures completed them" and
"3/54 … didn't finish them". Completed → Converted says "24% became clients",
its tip one line ("12/51 who completed the Adventures became clients"): not
converting yet is no drop. Beside each drop, in the numbers' column, a red
down arrow says the share that dropped ("21%"), its tip the drop's line;
Completed → Converted has none. The biggest drop's neck is plum, and
a red BIGGEST DROP tag sits beside its red drop (on a phone, over it) (PRs
#765, #766). Each bar carries its step's name, centred on it in white
(beside it, on its right, when the bar is too narrow); hovering the bar gives
its people by link, a line each: "51 shared links (75%)" over "17 personal
links (25%)" (PR #769). The counts no longer sit under a name on the left.

Each bar is split by the link that brought its people, using the Invite
window's two links:

- **Shared link** (grape): one link for everyone, posted or sent to a list.
  It scales, and it is the large firms' tool. Its login comes only after the
  Adventures, so its people have no name until they complete: at Clicked and
  Started they are a count (user, 2026-12-04).
- **Personal link** (ocean): made for one named person and their email. It is
  tracked from the first click, but one at a time: a small practice's tool.

The heading's key gives each link's clicks-to-clients rate: today 12% for
shared and 35% for personal.

Clicking a step opens who reached it: name, link and that step's date, latest
first. It has no filter by link (the user removed it, PR #767): the Link
column says it. Whoever stopped at the step
is tagged "Didn't start" or "Didn't finish", which can only be a personal
link's people. The shared link's unnamed people are a count under the list:
"+ 51 through the shared link: no names until they complete the Adventures
and log in".

Which rows came by which link, and every date, are placeholders drawn from
each name (`bookCrowd` in prospectGroup.ts). The rules are:

- Half the converted are personal.
- A fifth of the completed rows are personal.
- Every row without a KQ is personal, since a shared link's people have no
  row before they complete. "Last invited:" rows opened their link and never
  started; the rest started and stopped (Anna Abbot).
- The converted are picked from the Clients book.

The adoption demo's funnel does not split by link. Its people were invited by
name, so they are named at every step, and its lists have no Link column.

## The best next action (under the funnel, PR #766)

Under the funnel there is one banner: the best next action, about the biggest
drop, with the button that does it (the user's call, 2026-12-04: "must be THE
BEST NEXT ACTION"). It is headed BEST NEXT ACTION. The Nudge banner and the
Ready Now banner that used to sit beside it are gone.

- Drop at Started (people opened the link and never started): a warmer
  invite, with **Rewrite Invite** (below).
- Drop at Completed (people stopped part-way): the standing book's one who
  stopped halfway, with **Nudge**, which opens Resend Invite Link for them:

  > **3 stopped part-way through.** Start with Anna Abbot, who stopped
  > halfway: nudge Anna while it's fresh. · **Nudge**

  Once it is sent, the banner says they were nudged today and the button goes.
- The adoption demo passes its own button (its Nudge).
- When the banner has a button, the card opens on it.

## Every card ends on its best next action (2026-12-08)

The user's call: "for all 3 actionable insights, give the advisor the best
next action showing them how knomee can help them improve their metrics (and
how they can access it)". Each card's foot is the same banner (BestAction):
BEST NEXT ACTION, the finding in bold, what to do, how Knomee helps, and a
button that opens it.

- **Funnel:** Started drop → "Knomee wrote you a warmer invite: it promises
  their own Financial ID and says it takes a few minutes." · **Rewrite
  Invite**. Completed drop → "Start with Anna Abbot, who stopped halfway:
  Nudge resends Anna's link, and it opens right where Anna stopped." ·
  **Nudge**.
- **Who you're reaching** (follows the pie's toggle): the leading answer's
  action, then the API Store product that puts it in the advisor's CRM
  (Knomee feeds the CRM). Confidence with money → **Goals** ("which you
  already have", puts each one's goals and readiness in your CRM) · **Open
  Goals**. Help from advisor → **KnomeeProfile** ("in the API Store", puts
  each one's Financial ID in your CRM) · **Open KnomeeProfile**. The buttons
  open `#/api-store/<id>`; standing book only.
- **You vs. everyone on Knomee** (time to convert): "Yours take 34 days to
  become clients; on Knomee, 27. Meet your 13 Ready Now first: Knomee's KQ
  picks out who's ready from their answers." · **Show Ready Now** (the tier
  bar's Ready Now focus, the table scrolled into view; pressed, **Show
  Everyone**).

## Time to convert (You vs. everyone on Knomee, 2026-12-08)

The user's call: a line chart of "time to convert prospects across the
months", one line for the advisor, one for everyone on Knomee. Time to convert
= days **from sending the link to becoming a client** (the user's
definition), by the month they became one; the last six full months.

- Demo figures (`timeToConvert` in prospectGroup.ts): You 46 → 34, Knomee
  31 → 27.
- One axis, days from 0 (ticks 0/25/50); 2px lines, You in grape, Knomee in
  ash; each line's last value at its end; legend keys are pieces of line.
- Hover: a crosshair and one tip for the month, values first
  ("45 days · You", "30 days · Knomee").
- The plot takes the card's spare height (at least 200px), so the card stays
  as tall as the pie's beside it.
- It replaces the two answers' bars on the standing book; the adoption demo
  keeps the bars (with their foot as a best next action). Not filtered by
  tier.

## Rewrite Invite (the leak banner's button)

The best next action has this button when the biggest drop is people who
opened the link but never started:

> **14 opened your link but never started.** Make the invite warmer: say what
> they get at the end, their own Financial ID, and that it takes a few
> minutes. · **Rewrite Invite**

- **Rewrite Invite** opens a modal with the warmer words, already written,
  edited in place, and the link under them in the same box.
- **Copy Invite** copies the words and the link together; the button says
  Copied and the toast says "Invite copied".
- The people who never started are not in the table (they only clicked), so
  there is no one to email: the advisor shares the new words wherever they
  share the link.
- Standing book only; the adoption demo passes its own leak action.
- On a phone a banner's button goes under its words.

## Completed → Converted

Completed → Converted has the widest gap, but it is not tagged Biggest drop:
the people in it are still prospects in the table, not lost. Since PR #766 it
has no banner (the Ready Now banner was removed with the move to one best next
action); a tier focused in the tier bar still narrows the table.
