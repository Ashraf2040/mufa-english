import { env, pipeline } from './runtime/transformers.min.js';
import { audioStats, grammarSample, grammarSuggestion, transcriptFeedback } from './feedback.mjs';

const root = new URL('./', import.meta.url);
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = new URL('models/', root).href;
env.useBrowserCache = false; // Protected responses never persist across sessions.
env.backends.onnx.wasm.wasmPaths = new URL('runtime/', root).href;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.proxy = false;

let whisper, grammar;
const options = { device: 'wasm', dtype: 'q8', local_files_only: true };
const windows = (pcm, size) => {
  const parts = [];
  for (let i = 0; i < pcm.length; i += size) parts.push(pcm.subarray(i, i + size));
  return parts;
};
self.onmessage = async ({data}) => {
  try {
    if (data.kind === 'transcribe') {
      const { pcm } = data;
      if (!(pcm instanceof Float32Array) || pcm.length > 16000 * 125) throw Error('invalid_audio');
      const stats = audioStats(pcm);
      if (!stats) return self.postMessage({ kind: 'done', value: null });
      self.postMessage({ kind: 'status', value: whisper ? 'Listening on this device…' : 'Loading the private transcription model…' });
      whisper ||= await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', options);
      const text = [];
      // Chunk only long samples. Skip quiet chunks so silence isn't transcribed.
      for (const segment of windows(pcm, 29 * 16000)) {
        if (!audioStats(segment)) continue;
        const response = await whisper(segment, { max_new_tokens: 160 });
        if (response?.text?.trim()) text.push(response.text.trim());
      }
      self.postMessage({ kind: 'done', value: transcriptFeedback(text.join(' '), stats) });
    } else if (data.kind === 'grammar') {
      const source = grammarSample(String(data.text || '').slice(0, 8000));
      if (!source) return self.postMessage({ kind: 'done', value: null });
      self.postMessage({ kind: 'status', value: grammar ? 'Checking the selected sentence…' : 'Loading the private grammar model…' });
      grammar ||= await pipeline('text2text-generation', 'TeXlyre/grammar-t5-small-onnx', options);
      const [response] = await grammar(`Correct the grammar: '${source}'`, { max_new_tokens: 70, num_beams: 2 });
      self.postMessage({ kind: 'done', value: grammarSuggestion(source, response?.generated_text || '') });
    } else throw Error('unknown_request');
  } catch {
    self.postMessage({ kind: 'error' });
  }
};
