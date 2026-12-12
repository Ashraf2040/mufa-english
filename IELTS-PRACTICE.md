# MUFA IELTS Preparation

Original Academic-style practice. No authentic IELTS papers, logos, passages, audio or answers are included. It is independent and not endorsed by IELTS. General Training is not implemented. The source and reference links here are developer notes, not part of the learner flow.

- IELTS Academic format: https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test
- Published Listening reference points: https://ielts.idp.com/egypt/results/scores/listening
- Published Academic Reading reference points: https://ielts.idp.com/egypt/results/scores/reading
- Writing criterion names: https://ielts.org/news-and-insights/ielts-writing-band-descriptors-and-key-assessment-criteria
- In-app republication restrictions: https://ielts.org/legal/ielts-copyright-and-trade-mark-statement

The Listening tracks are shorter than on the real test and use synthetic speakers. Reading and Listening use selected IELTS item types. The same original set appears in practice and the mock; it does not support a clean retest after review. Reference conversions are presented alongside objective scores for comparison only: the MUFA test has not been benchmarked or calibrated. Writing supplies counts and a self-review checklist, Speaking supplies optional local playback, and a human reviewer can add practice estimates. No overall band is generated.

The IELTS flow does not make progress writes or upload learner responses. Drafts and test scores are session memory only. Microphone recording is optional and uses MediaRecorder and local object URLs, not SpeechRecognition. Tracks stop on leaving the view, and recordings are not persisted.

To regenerate the natural synthetic Listening assets, run `python scripts/render-ielts-natural.py /path/to/en_GB-vctk-medium.onnx /path/to/empty-staging` with pinned Piper TTS 1.9.1, Node 22, and FFmpeg, then review and copy only the MP3 files. The original Festival Lite render remains available for comparison. See `public/ielts-audio/VOICE.txt` for attribution. No third-party runtime files are distributed by this feature. To verify the objectives and reference boundaries, run `node scripts/verify-ielts.mjs` (Node 22.15+).

## Reviewer-assisted scoring

A teacher familiar with the IELTS criteria may read both prompts, the Task 1 data and both drafts, and listen to all eight speaking recordings on the same device. MUFA neither supplies nor verifies reviewers. It accepts complete, whole-band criterion inputs from the reviewer, applies equal weighting within the skill/task, and gives Writing Task 2 twice the weight of Task 1. For this practice report, the resulting section average is rounded once to the nearest half band, with ties rounded up. Marks are labeled as reviewer-entered estimates. No audio, drafts or reviewer inputs are saved or sent anywhere by MUFA. This is a fixed-prompt simulation, not an interactive examiner interview.

The Reading texts total approximately 2,345 words, within the Academic format range published by Cambridge. The Listening audio totals approximately 22 minutes before review; synthetic accents and shortened timing remain differences from the real test. Total text length and timing checks do not establish equivalent difficulty. Independent piloting with a range of learners rated on a reference IELTS form and blind dual human rating of Writing/Speaking would be needed before using these scores as an overall band prediction.

- Full timing and Reading length: https://www.cambridgeenglish.org/exams-and-tests/ielts/test-format/
- Weighting and rubric criteria: https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail
- Computer Listening: https://takeielts.britishcouncil.org/what-is-ielts/how-it-works/test-format/listening
