# MUFA English

A premium English learning app — 5 levels (A1–C1), Mia the avatar coach,
Live Talk, Study Groups, a Live Call Room, and Teacher Interview practice —
built with Next.js 14 (App Router), plain CSS, and Vercel Blob storage.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm start
```

Node 18+ is required (tested on Node 24 / npm 10).

## How storage works

All data lives in **one JSON document, `mufa-db.json`**, in a private
Vercel Blob store, read and written with `get` / `put` from `@vercel/blob`
(see `app/lib/db.js`). The DB shape is:

```json
{
  "users": [{ "id": "...", "name": "...", "email": "...", "passHash": "...", "salt": "...", "google": false, "createdAt": "..." }],
  "sessions": [{ "tokenHash": "...", "userId": "...", "expiresAt": "..." }],
  "progress": { "<userId>": { "xp": 0, "streak": 0, "lastActive": null, "lessons": {}, "pronStages": {}, "certificates": [], "history": [], "interviews": [], "liveSessions": [] } },
  "groups": [{ "id": "...", "name": "...", "level": "B1", "creatorId": "...", "members": [], "messages": [], "videos": [] }]
}
```

Writes are serialised through a module-level promise lock plus a short
in-memory cache, so concurrent requests cannot lose each other's updates.

### Setting up Blob on Vercel

1. In the Vercel dashboard, create a Blob store for the project
   (Storage → Blob).
2. Vercel sets `BLOB_STORE_ID` automatically and provides OIDC auth —
   **no token is hardcoded anywhere in this codebase** and none is needed.
3. Deploy. API routes will then read/write `mufa-db.json`.

If `BLOB_STORE_ID` is missing at runtime, every API route returns a clear
JSON error — `{ "error": "storage_not_configured" }` (HTTP 503) — instead of
crashing, and the frontend shows a friendly message explaining what to set.

## Auth

- Email + password sign-up / sign-in. Passwords are hashed with PBKDF2
  (100,000 iterations, SHA-512) with a per-user salt — plaintext passwords
  are never stored, and `passHash` / `salt` are never sent to the client.
- Sessions are random 32-byte hex tokens; only their SHA-256 hash is stored
  in the DB. The token is sent as an HttpOnly cookie `mufa_session` with a
  30-day expiry.
- Sign out and account switching are in the top bar.
- Every account keeps its own progress, XP, streaks, certificates, groups
  and live-session history.

### Password reset / set a password

- **Set a first password** (`POST /api/auth/set-password`): for legacy
  accounts created through the old Gmail-only sign-in that have NO password
  hash. The owner enters the email address and a new password (min 6
  characters) on the sign-in screen ("Forgot password? / Set a password
  for an old account"). It only works when the account has no password
  yet — accounts that already have a password are refused (403), so this
  can never take over a password-protected account. Progress, XP and
  certificates are untouched; the account then signs in with email +
  password normally.
- **Forgot password** (`POST /api/auth/forgot-password`): creates a real
  reset token — secure random, only its SHA-256 hash stored, 1-hour
  expiry, single-use — and a reset page at `/reset?token=…` consumes it
  (`POST /api/auth/reset-password`, all other sessions revoked on success).
  **Email delivery is NOT configured**: no email is sent and the UI says
  so plainly instead of faking it. To enable real reset emails, connect
  an email provider (e.g. Resend — set `RESEND_API_KEY` in Vercel — or
  SendGrid / SMTP) and have `/api/auth/forgot-password` send the link
  `https://mufa-english.vercel.app/reset?token=<raw-token>`.
- **Change password** (`POST /api/auth/change-password`, in My account on
  the Progress tab): signed-in users only, current password required,
  other sessions revoked.
- All password endpoints are rate-limited to 5 attempts per hour per
  email / IP, with human error messages and server-side validation.

## Honest limits

- **Sign-in is email + password only.** The old "Continue with Google"
  button was removed (Dec 2026 QA, F3): it was Gmail-address based, not
  Google OAuth — anyone typing an address got that account. Real Google
  OAuth would need a Google Cloud client ID, which is not configured
  inside this app. Accounts created through the old Gmail route have no
  password; they can set a first password from the sign-in screen
  ("Forgot password? / Set a password for an old account") and keep all
  their progress. General forgot-password emails are not sent yet — see
  "Password reset" above.
- **Scoring is honest, and the server re-scores.** Lesson scores are
  computed server-side from the raw answers (correct / total); Coach and
  Interview answers are re-scored server-side from the raw text. Typed
  answers never get a pronunciation score — pronunciation is only
  assessed from real speech. Gibberish or repeated answers score near 0.
  XP is earned per correct answer / real practice, never the raw score.
- **Certificates** unlock only after at least 10 of a level's 12 lessons
  are finished with scores of 70%+ and the level average is 70%+. Level
  % is lessons completed / total lessons, not the average score.
- **Groups are members-only.** Only groups you joined are listed; other
  groups show name/level/member count only until you join. Group reads
  and writes are membership-checked server-side.
- **Live Call monitoring** only appears after real speech or typed lines
  exist; Mia replies to typed chat lines; a session is only claimed as
  "posted to the group feed" when it actually was (member of a group).
- **The Live Call Room is Mia-hosted practice, not peer-to-peer calling
  between two phones.** Mia hosts, gives topics and live feedback. The UI
  labels this honestly. No WebRTC / Daily / Firebase keys are used or
  invented.
- Speech (listening/pronunciation) uses the browser's built-in
  Web Speech API (`speechSynthesis` / `SpeechRecognition`). Where a browser
  does not support voice recognition, typing fallback is always offered.
- Certificates unlock when a level's average lesson score is 70% or higher.

## Features

- **Learn:** 5 levels × 6 skills (Listening, Reading, Pronunciation,
  Grammar, Phonics, Real Life), each with 2 playable lessons, spoken
  movie-style scenes, comprehension questions and scores 0–100. XP and
  streaks update on completion.
- **Phonics A–Z:** all 26 letters with sound, example word, sentence and
  voice practice.
- **Real Life:** 4 situations per level (20 total), as role-plays.
- **Coach Mia:** 25 questions (5 per level) with voice/typing answers,
  model answers, and assessment of pronunciation, fluency, grammar and
  vocabulary with a CEFR estimate and personal tips. Plus a 5-stage
  Pronunciation Level-Up (pass at 70+ to unlock the next stage).
- **Live Talk:** 4 real-time voice conversations with per-line coaching.
- **Study Groups:** create/join groups, group chat, share YouTube videos
  with a discussion prompt and a Watch Together panel.
- **Live Call Room:** pick a group + topic, join with Mia hosting, big
  SPEAK button, mic on/off, who's-speaking tiles, turn-taking, topic
  prompts, typing fallback, live monitoring bars that only appear after
  real speech/text, Mia replies to typed chat, and personal feedback
  saved to Progress and posted to the group feed only when you are
  actually a member of that group.
- **Interview:** Teacher interview at an international school — pick a
  vacancy subject (English, Maths, Science, Art, PE, Music, ICT,
  Kindergarten), an office scene with Ms. Carter (HR interviewer), 11
  questions across About You, Methods & Strategies, Subject Knowledge and
  Your Questions, live feedback, model answers, detailed scores and a
  printable report.
- **Reports & certificates:** every evaluation has a Print / Save as PDF
  button opening a premium MUFA-branded report; print CSS hides the app
  navigation.

## Real Call Room — Zoom-style features (Dec 2026)

The room at `/live/[code]` is a real PeerJS WebRTC mesh (2–4 people).
On top of video, chat and Reham's facilitator prompts it now has:

- **Share screen** — `getDisplayMedia`, sent as a second PeerJS call so
  the camera call is never disturbed. While anyone shares, the layout
  switches to stage mode: the shared content fills the main area and
  participant videos shrink to a filmstrip; stopping the share returns
  to the equal grid. The active speaker gets an orange ring.
- **Share material** — pick a PDF or PowerPoint file. PDFs render for
  everyone with pdf.js (worker served from `/pdf.worker.min.mjs`, copied
  into `public/` by `scripts/copy-pdf-worker.js` on postinstall) and the
  page number stays in sync over the data channel. **PowerPoint slides
  do NOT render natively**: no free, reliable client-side .pptx renderer
  exists, so a .pptx is shared as a file everyone can download and is
  presented with Share screen instead. Files are sent peer-to-peer in
  64 KB chunks (max 10 MB); nothing is uploaded to the server.
- **Whiteboard** — a shared canvas (pen colours, eraser, clear). Strokes
  sync live over the data channel; anyone can open it, the host can
  clear it or lock it. New joiners receive the current board as a
  snapshot.
- **Recording (host only)** — MediaRecorder composites the stage +
  participant videos onto a canvas and mixes the audio tracks, then
  downloads a `.webm` to the host's device. Nothing is uploaded or
  stored server-side. While recording, EVERYONE in the room sees a red
  "● Recording" banner with the recorder's name and elapsed time — there
  is no hidden recording.

Honest limits: **screen sharing and recording do not work on iPhone
Safari** (iOS does not allow `getDisplayMedia`, and MediaRecorder +
canvas capture is not reliable there). Both work best on desktop or
Android Chrome, and the room says so in the UI instead of failing
silently. A real 2-device screen-share/record test has not been run
here — the mesh was verified for 2-person video calls only.

## Admin vs user accounts

Every account has a `role`: `admin` or `user` (default `user`).

- **Admin dashboard:** `/admin` — visible only to admins (everyone else
  is redirected Home). It lists all registered users (name, email, level
  derived from lessons completed, XP, streak, last active), lets the
  admin send an announcement to **all users** or to **selected users**
  (shown on their Home as a dismissible banner — never forced, never by
  email), and shows group safety reports (open/resolved). Admins can
  delete accounts (any account except their own, so the owner can also
  remove a test admin account).
- **Privacy limit, stated in the dashboard:** an admin **cannot** read
  users' private group chats or passwords. Passwords are PBKDF2-hashed
  and never visible to anyone; the admin API returns account + progress
  summaries only, never hashes, salts or chat contents.
- **Bootstrap:** the owner's accounts —
  `ashrafflefl2030@gmail.com` and `m_a199025@yahoo.com` — are granted
  `admin` by a server-side seed (`seedAdminRoles` in `app/lib/db.js`)
  that runs **only while no admin exists yet**. It sets the `role` field
  on accounts that already exist; it never sets or changes any password
  and never locks anyone out — if it finds no matching account it simply
  does nothing. More admins can be added with the `MUFA_ADMIN_EMAILS`
  env var in Vercel (comma-separated emails); anyone signing up with a
  listed email gets `admin` immediately.
- **Manual path (if the seed ever fails):** an existing admin can be
  created by editing `mufa-db.json` in the Vercel Blob store and setting
  `"role": "admin"` on the owner's user record — no password change is
  needed. (The seed re-runs on every load until an admin exists, so this
  should not be needed.)

## API routes

All under `app/api/`, all JSON, all guarded by the session cookie except auth:

| Route | Purpose |
| --- | --- |
| `POST /api/auth/signup` | `{ name, email, password }` |
| `POST /api/auth/signin` | `{ email, password }` |
| `POST /api/auth/signout` | Clears the session |
| `GET /api/auth/me` | Current user |
| `POST /api/auth/set-password` | Set a first password — legacy no-password accounts only |
| `POST /api/auth/forgot-password` | Create a 1-hour single-use reset token (no email sent yet) |
| `POST /api/auth/reset-password` | `{ token, password, confirmPassword }` — consumes the token |
| `POST /api/auth/change-password` | Signed-in, current password required |
| `GET/POST /api/progress` | Dashboard / record a result (XP = score) |
| `GET/POST /api/groups` | List / create groups |
| `POST /api/groups/[id]/messages` | Post a chat message |
| `POST /api/groups/[id]/videos` | Share a YouTube video |
| `POST /api/live/end` | Save live-call feedback |
| `GET /api/live/history` | Live-call history |
| `POST/GET /api/interviews` | Save / list interview results |
| `GET /api/certificates` | Earned certificates |
| `GET /api/admin/users` | Admin only: all users (no hashes, no chats) |
| `DELETE /api/admin/users/[id]` | Admin only: delete an account (not your own) |
| `GET/POST /api/admin/announcements` | Admin only: list / send announcements (all or selected users) |
| `GET/POST /api/admin/reports` | Admin only: group safety reports, mark resolved |
| `GET /api/announcements` | My announcements (all + targeted at me, minus dismissed) |
| `POST /api/announcements/[id]/dismiss` | Dismiss one announcement for me |

## Files

- `app/page.js` — the whole SPA shell (bottom nav: Home, Learn, Coach,
  Live, Groups, Progress, Interview) and all tab screens
- `app/data/content.js` — all lesson, coach, situation and interview content
- `app/lib/db.js` — Blob load/save, cache + write lock, XP/streak/certificates
- `app/lib/auth.js` — PBKDF2 hashing, session tokens, cookie helpers
- `app/components/Avatar.js` — Mia (SVG) and the interview office scene
- `app/components/Mia3D.js` — 3D Mia / Ms. Carter (see below)
- `app/components/MeetingRoom3D.js` — 3D Live Call Room (see below)
- `app/components/Report.js` — printable MUFA-branded report
- `app/globals.css` — plain CSS, mobile-first, wrapping level grid
  (never a horizontal carousel — all 5 level cards fit a 390px phone)

## 3D avatar, interview room & meeting room

Reham is rendered in 3D (`app/components/Mia3D.js`, GLB in
`app/components/RehamGLB.js`), the Live Call Room
is a 3D virtual meeting room (`app/components/MeetingRoom3D.js`), and
the Teacher Interview is a 3D office (`app/components/InterviewRoom3D.js`).
All three are lazy-loaded with `next/dynamic` (`ssr: false`) so the 3D
libraries never block the first paint, and the existing 2D SVG avatar /
2D tile layout / 2D office scene stay as the fallback everywhere.

### Ms. Carter and Reham are now real rigged GLBs

- **Ms. Carter** — `public/models/ms-carter.glb` (2.1 MB), Microsoft
  Rocketbox "Female_Adult_07", **MIT licensed** (full text in
  `public/models/LICENSE.md`, Copyright (c) 2020 Microsoft). Converted
  from the original FBX with `gltf-transform optimize` (textures resized
  to 1024 px, meshopt compression): 4.48 MB → 2.13 MB, under the 3 MB
  budget. It carries 67 morph targets — 15 Oculus visemes
  (`viseme_aa/E/I/O/U/...`) plus the full ARKit set (`jawOpen`,
  `eyeBlinkLeft/Right`, `mouthSmileLeft/Right`, `browInnerUp`, …) — and
  a full humanoid skeleton. `app/components/CarterGLB.js` drives the
  visemes from the spoken text (same timing as the procedural avatar),
  blinks, smiles/frowns and nods via the Head bone. If the GLB fails to
  load or decode, an error boundary renders the procedural Carter
  instead — never a blank box.
- **Ready Player Me was checked again and is NOT usable**: avatars are
  CC BY-NC-SA 4.0 (non-commercial) and Ready Player Me shut down on
  31 January 2026 after its acquisition, so the commercial licensing
  route no longer exists.
- **Reham** — `public/models/reham.glb` (~1.1 MB), Microsoft
  Rocketbox "Female_Adult_15", **MIT licensed** (full text in
  `public/models/LICENSE.md`). Same pipeline as Ms. Carter (Blender
  conversion with `convert-rocketbox.py`, then `gltf-transform
  optimize` with meshopt): 10.7 MB → 1.07 MB. Also 67 morph targets
  (15 Oculus visemes + full ARKit set) and a full humanoid skeleton.
  Two texture edits match the user's reference photo: the blouse was
  recoloured slate blue → light blue and the hair lightened light
  brown → golden blonde; the outfit stays professional and modest.
  `app/components/RehamGLB.js` drives visemes, blinks, smiles and
  head motion exactly like CarterGLB. If the GLB fails to load, an
  error boundary renders the procedural Reham instead — never a blank
  box. The procedural Reham (honey-blonde hair, teal blazer) remains
  the fallback and the Lite-mode avatar.

### Gestures (both avatars, shared model)

Expressions drive a damped gesture system — nothing snaps or jumps:
`greeting` (warm wave on meeting), `explaining` (open hands while
talking), `correct` (encouraging nod + thumbs-up), `wrong`/`thinking`
(hand-to-chin, concerned brows), `listening` (soft nods while the
learner answers), `your-turn` (short beckoning gesture), `celebrate`
(arms-up on a great score, ≥ 90), `smile` (idle). One-shot gestures
play once with a smooth in/out envelope; sustained ones hold while the
expression is active. All motion is eased with `THREE.MathUtils.damp`
and frame deltas are clamped, so a hitch can never teleport the avatar.

### Framing & stability (BIG, STABLE)

- Cameras frame the avatar **big, head-and-shoulders**: the standalone
  avatar camera moved closer (z 5.4 → 4.3), Mia in the meeting room is
  now scale 1.0, and Ms. Carter fills the upper half of the interview
  office. The head is never clipped and the avatar is never hidden
  behind the table/desk at any orbit angle (camera targets aim at the
  head/shoulders, desk props sit below the sightline).
- Orbits are gentle and capped (auto-rotate 0.4–0.45, min/max distance
  clamped, no panning); camera focus drifts toward the active speaker
  with a damped lerp. Pixel ratio is capped at 1.75, shadows are
  1024 px, and weak devices fall back to Lite/2D instead of stuttering.

### Why Reham's GLB took so long to source

No free, license-clear rigged female humanoid GLB with facial
blendshapes/visemes under ~3 MB was available off the shelf:

- **Ready Player Me** — avatars are generated per user; the sample avatar
  IDs circulating in third-party repos are other people's avatars, and
  commercial use of RPM avatars requires becoming a registered RPM
  partner. Redistributing one was not license-clear, so none was used.
- **Quaternius (CC0)** — the packs are rigged and animated, but they are
  low-poly game characters (knight / soldier / adventurer, FBX/OBJ, no
  GLB), with no facial blendshapes, no visemes and no teacher character;
  a 2026 Quaternius Asset License note also makes the old CC0 wording
  ambiguous for new downloads. None was used.

The solution was the same as for Ms. Carter: take a Microsoft
Rocketbox FBX (MIT licensed) and convert it with Blender +
`gltf-transform optimize`. Reham is Female_Adult_15 — picked from the
full Rocketbox catalogue by viewing every candidate's preview render:
long hair down, blue top, professional, clearly different from
Ms. Carter, and the closest match to the user's blonde reference
photo (hair lightened to blonde and blouse recoloured light blue in
the textures). The two downloaded models in the app are the
MIT-licensed Rocketbox GLBs for Ms. Carter and Reham (see above);
`AvatarModel` in `Mia3D.js` remains the procedural fallback for both.

### Libraries (all free, open source)

| Package | Licence | Purpose |
| --- | --- | --- |
| `three` | MIT | WebGL rendering |
| `@react-three/fiber` v8 | MIT | React renderer for Three.js (React 18) |
| `@react-three/drei` v9 | MIT | `Html` name tags, `OrbitControls`, `useProgress` |

### How it works

- **Idle animation** — breathing (subtle chest scale), blinking every
  2–5 s, gentle head/eye drift, hand gestures while talking.
- **Lip-sync (approximate)** — `speak()` / `stopSpeak()` in `app/page.js`
  dispatch a window `CustomEvent('mufa-mia-speaking')` with
  `{ speaking, text, charIndex }`; `Mia3D` subscribes and cycles the
  mouth open amount from the spoken text (vowels open wider than
  consonants, ~7 letters/second), nudged by the utterance `boundary`
  events when the browser fires them. `speechSynthesis` exposes no audio
  analyser, so this is a visual cue, not true phoneme-accurate lip-sync.
- **Expressions** — `expression="smile" | "greeting" | "explaining" |
  "correct" | "wrong" | "thinking" | "listening" | "your-turn" |
  "celebrate"`: Coach result ≥ 90 → celebration (`celebrate`), ≥ 70 →
  encouraging nod + thumbs-up (`correct`), < 40 → hand-to-chin and
  concerned brows (`wrong`); lessons and "Hear Mia" use `smile`.
  Interview feedback drives Ms. Carter the same way (greeting wave on
  entry, beckoning while it is the learner's turn, listening nods while
  answering, celebration on ≥ 90).
- **Fallback & Lite mode** — 3D is skipped (2D SVG / 2D tiles shown)
  when WebGL is unavailable, the device has ≤ 4 CPU cores or ≤ 4 GB RAM,
  the WebGL context is lost, or **Lite mode** is on. Lite mode is a
  global state in `Home` (toggle in the Live tab, "🪶 Reduce 3D / Lite
  mode"), remembered in `localStorage` (`mufa-lite-3d`), and it switches
  every 3D surface in the app back to 2D at once.
- **Meeting room** — bright teal + white room, table, chairs, wall screen
  showing the call topic, Mia seated at the table facing the camera,
  "You" and up to 3 group members as simple 3D seats with name tags, a
  pulsing green ring on the active speaker, slow auto-orbit camera that
  drifts its focus toward whoever is speaking. Canvas is 100% wide and
  280 px tall, so it fits a 390 px phone. Call logic (SPEAK, chat,
  meters, endCall) is untouched.
- **Interview room** — a 3D office (`InterviewRoom3D.js`): desk with
  papers, notepad, pen, mug and a "MS. CARTER — HR" name plate; a
  whiteboard showing the subject, phase and "Question n of 11"; a
  bookshelf, plant and window; the real GLB Ms. Carter seated behind
  the desk opposite the candidate, with "You" on the near side. The
  camera leans toward Ms. Carter while she asks and toward the
  candidate while the learner answers. Interview flow, questions,
  scoring, save-and-resume and the printable report are untouched.

## QA retest fixes (Dec 2026, 3D upgrade)

- **Coach scoring (server-side, `app/lib/assess.js`)**: repetition detection
  (unique/total word ratio, max word frequency) and a relevance gate
  (content-word overlap with the question/model). One word repeated 24 times
  scores 8/100; off-topic English ("the moon sells cheese to the ocean")
  scores 18/100 (cap 35); gibberish scores 5.
- **Interview live feedback** uses the same `assessInterviewAnswer` scorer as
  the final server result, so a repeated answer shows ~15 immediately.
- **Pronunciation scores are never trusted from the client**: `/api/progress`
  `type: 'pron'` recomputes from the raw microphone transcript against the
  stage's target sentence; no transcript returns 400
  `pronunciation_evidence_required`. Live Talk scores are recomputed from
  answered/total counts. Interviews can only be scored via `/api/interviews`.
- **Live Talk**: empty "Next" is blocked; the first tap on a "You" line shows
  Mia's feedback (score + tip) on the typed/spoken line before advancing.
- **Mia's call replies** react to what the learner actually wrote (questions,
  feelings, greetings, short answers, key content words).
- **Sign-in error** is cleared when switching between Sign in and Sign up.
- **Groups are private by default**: new groups get an invite code; joining
  needs the code or the creator's approval (`POST /api/groups/[id]/approve`);
  discovery returns the group name only — no level, member count, chat or names.
- **Audio**: voice loading is awaited and the "No English voice found on this
  device" banner is kept (see `speak()` in `app/page.js`).

## 3D avatar & meeting room — framing notes

- Mia's camera is aimed at her middle (y≈1.05) so her head is never clipped
  at small sizes; in the room she sits raised so her head and shoulders show
  above the table. The wall screen topic is drawn as a canvas texture on the
  screen mesh, so the text always fits inside the screen.
- Screenshots (desktop + 390px) live in `screenshots/`.

### English voice choice

The first-visit voice choice is stored in this browser. Use the profile menu
under **App voice** to change it. Lessons use the selected recording and its
own dialogue timings. For live prompts, MUFA uses a matching device voice
when a fixed recording isn't available. It doesn't substitute the other
accent. Speech recognition is requested in the selected variety; the browser
controls which recognition services are available. The app doesn't change
third-party videos, other callers' voices, or saved learner recordings.

The 44-sound curriculum is still based on British RP. American mode provides
American word examples where they fit and labels the RP-specific lessons
that require British mode. This isn't a second, independently written
American phonics curriculum. The existing lip-sync clips contain American
speech, so only American mode plays them.

New US assets use the pinned from-scratch LibriTTS High model; new UK assets
use the pinned VCTK model with a Hi-Fi TTS base. Each asset folder's VOICE.txt
names its revisions and training sources. Build small-asset inputs with
`node scripts/build-variant-jobs.mjs <jobs-directory>`. Run
`render-variant.py` with the pinned model and a separate staging directory per
job file. Run `render-dialogue-us.py` with the pinned US model for the
American scene bank and timings. Move completed outputs to their matching
folders, then run `node scripts/verify-variant-audio.mjs`.
