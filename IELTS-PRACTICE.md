# MUFA IELTS Preparation

Original Academic-style practice. No authentic IELTS papers, logos, passages, audio or answers are included. It is independent and not endorsed by IELTS. General Training is not implemented. The source and reference links here are developer notes, not part of the learner flow.

- IELTS Academic format: https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test
- Published Listening reference points: https://ielts.idp.com/egypt/results/scores/listening
- Published Academic Reading reference points: https://ielts.idp.com/egypt/results/scores/reading
- Writing criterion names: https://ielts.org/news-and-insights/ielts-writing-band-descriptors-and-key-assessment-criteria
- In-app republication restrictions: https://ielts.org/legal/ielts-copyright-and-trade-mark-statement

The Listening tracks are shorter than on the real test and use synthetic speakers. Reading and Listening use selected IELTS item types. The same original set appears in practice and the mock; it does not support a clean retest after review. Reference conversions are presented alongside objective scores for comparison only: the MUFA test has not been benchmarked or calibrated. Writing supplies counts and a self-review checklist, Speaking supplies optional local playback and self-review, and no overall band is generated.

The IELTS flow does not make progress writes or upload learner responses. Drafts and test scores are session memory only. Microphone recording is optional and uses MediaRecorder and local object URLs, not SpeechRecognition. Tracks stop on leaving the view, and recordings are not persisted.

To regenerate the local synthetic Listening assets, run `node scripts/generate-ielts-audio.mjs` with Python 3, FFmpeg and the Festival Lite (CMU) runtime and voices installed. No third-party runtime files are distributed by this feature. To verify the objectives and reference boundaries, run `node scripts/verify-ielts.mjs` (Node 22.15+).
