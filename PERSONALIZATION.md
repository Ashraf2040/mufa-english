# Personalization — how MUFA English addresses the learner by name

Reham (the avatar coach) talks to the learner by their own first name
everywhere the app speaks to them. Example: a learner named Youssef
hears "Good start, Youssef!" and sees his name instead of "You" in
role-plays.

## How the first name is derived

`app/lib/personalize.js` — `firstName(user)`:
1. First word of the account's display name ("Ashraf Ahmed" → "Ashraf").
2. If there is no usable name, the letters before "@" in the email
   ("sara.khan@example.com" → "Sara"). Handles like `m_a199025` give
   only one leading letter, so they fall through to:
3. `"friend"`.

The name is derived at render time from `user.name` — never cached —
so changing it in **My account** (`POST /api/auth/change-name`,
name shown in Progress → My account) takes effect immediately
everywhere. The route validates 2–40 letters/spaces/apostrophes/
hyphens and rejects emails, links, phone numbers and rude words
(kids safety — names are shown to other learners in groups and calls).
Certificates still show the full name.

## Where personalization APPLIES (display layer only)

- App header: "Hi Ashraf • XP • streak"
- Home greeting: "Hi Ashraf! 👋" and "Today with Reham — Ready when
  you are, Ashraf"
- Reham's Coach intro, assessment heading ("Reham's assessment for
  Ashraf — 82/100") and tips ("Reham's tip for Ashraf: …")
- Lesson dialogues: the "You" speaker label shows the first name
  (via `displaySpeaker(who, first)`); "Say it yourself" prompt
- Live Talk: dialogue "You" label, Reham's line feedback heading,
  and Reham's chat replies (`miaReplyFor(text, prev, first)` in
  `app/lib/mia.js` weaves the name into greeting / question / happy
  replies)
- Live Call welcome: "Welcome, Ashraf, to the Live Call!"
- Real Call Room: Reham's facilitator replies use the caller's name
- Group welcome message (server-side, `POST /api/groups`):
  "Welcome to …! Ashraf, introduce yourself and practise together."
- Interview lobby: "Good luck, Ashraf — take a breath, smile…" and
  the candidate seat in the 2D scene shows the first name

## Where it DELIBERATELY does NOT apply (safety rule)

- Quiz questions, answer options and correct answers are NEVER changed.
- Lesson script TEXT is never rewritten: only the "You" speaker label
  is swapped at display time. Named characters inside scripts (Sara,
  Omar, Karim, Reham herself, …) stay exactly as written — a blind
  find-and-replace would break scoring and the questions being asked.
- Server scoring, certificates (full name), progress keys and stored
  data are untouched.
- Group join/approval messages keep the member's full name
  (identification), and the end-of-call report keeps the full name.

## Rename note

The coach's name is **Reham** everywhere user-facing (was "Mia").
Internal identifiers were intentionally left alone where renaming
risks breakage: component `MiaAvatar`, `Mia3D`, CSS class `.mia3d`,
event `mufa-mia-speaking`, `userId: 'mia'`. Ms. Carter (Interview,
Rocketbox GLB) is unchanged.
