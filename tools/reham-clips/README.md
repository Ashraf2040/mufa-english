# Reham talking clips: how they were made

Free, zero-spend, no watermark. Same pipeline for the 17 clips in `public/clips/` and the follow-up batch.

## Pipeline
1. Voice: `edge-tts`, voice `en-US-AriaNeural` (see `cells/03_tts.sh`). Script text is in `scripts.csv`.
2. Face: `face512.png` (the single Reham photo, nothing else).
3. Lip-sync: SadTalker (github.com/OpenTalker/SadTalker) on a free Colab T4, torch 2.0.1+cu118 in a uv venv (python 3.10).
   `inference.py --enhancer gfpgan --preprocess full --size 256`, with `MPLBACKEND=Agg`.
   basicsr needs `sed -i 's/torchvision.transforms.functional_tensor/torchvision.transforms.functional/' .../basicsr/data/degradations.py`.
   About 2.5-3 min per clip. See `cells/04_inference.sh`.
4. Post (`post.py`, `cells/05_post.sh`): Reinhard color transfer to the photo, temporal mouth smoothing and slight parting warp,
   subtle smile lift, procedural blinks (SadTalker never renders them), 768x768 25 fps h264 CRF20 + aac 96k.
5. Web copy: downscale to 480x480 with ffmpeg (`ffmpeg -i in.mp4 -vf scale=480:480 -c:v libx264 -crf 22 -c:a aac out.mp4`).
6. Colab output is read back as base64 parts (`cells/06_extract_b64.sh`), since runtimes get reclaimed.

## Notes
- Owner of the Colab account: the project owner's Google account. No keys or tokens are used or stored here.
- Colab free T4 quota runs out after ~3h; runtimes can die mid-run, so process and extract in chunks of ~7 clips.
- Cells are plain shell snippets for Colab `%%bash` cells; the repo-clone/torch/deps setup cells are not included here.
