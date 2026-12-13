import { createHash } from 'node:crypto';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { get, list, put } from '@vercel/blob';

const MANIFEST = "370ad9e7e678ab409b716f1e35125490d59162b02ead4241d0bf37f3ecd387ed  feedback.mjs\n66416f5ae7db2c76ea97dea2ff5983683845059f17036b4e2bea8c03335c24a8  models/TeXlyre/grammar-t5-small-onnx/config.json\nd5f22f28f1346c5bab3a565dbe0bcf7dc902873bd1fbca488d9d0a8521b518dc  models/TeXlyre/grammar-t5-small-onnx/generation_config.json\n31bb069879c41f1499d147d9e73f07cfb6b384ed7494c68e0aa8ca3c6a2ec5d8  models/TeXlyre/grammar-t5-small-onnx/onnx/decoder_model_merged_quantized.onnx\nda514c8beb8190f410e8b12f525106d45534b649d58161bce528bcdefaf0aa18  models/TeXlyre/grammar-t5-small-onnx/onnx/encoder_model_quantized.onnx\nf5dfec163765e18e270537fe896c49f5fad74db1525641d9b255a3008b999596  models/TeXlyre/grammar-t5-small-onnx/tokenizer.json\n7a9871da23943bc2c2c26c5d666ab068d75807548d58f93c96df79262e01c36e  models/TeXlyre/grammar-t5-small-onnx/tokenizer_config.json\n37a1073be00d19118c06557896c7c148598f4d8277edc0f5bc07c9f5554839f1  models/Xenova/whisper-tiny.en/config.json\n132c95ba9db45f4498f2eab3fea7c1d6a174005010f8f6b7d20cfd5e9795996b  models/Xenova/whisper-tiny.en/generation_config.json\ndbb2e063b7fbc41d9803b9698f93ecb035c50cbb3fb87b56cb131e4a5eb99059  models/Xenova/whisper-tiny.en/onnx/decoder_model_merged_quantized.onnx\n8cc3c6f8563d1b3fbd2c5af9f64c2bed8b020bc593c402d1ef53b9f08fbf1b90  models/Xenova/whisper-tiny.en/onnx/encoder_model_quantized.onnx\na6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d  models/Xenova/whisper-tiny.en/preprocessor_config.json\nc6ee8f089220a5b1188f6426456772572671c6141ae007eecb83c6a8349f5deb  models/Xenova/whisper-tiny.en/tokenizer.json\ne082c1ad251541bf277967a703252cddd4bb37a71a43737e03d050c22ec08238  models/Xenova/whisper-tiny.en/tokenizer_config.json\n08fb86ec433c78bfb032c5d84a68b8e8e5a8d81268fa39e24314179a5767a5b9  runtime/ort-wasm-simd-threaded.jsep.mjs\nc46655e8a94afc45338d4cb2b840475f88e5012d524509916e505079c00bfa39  runtime/ort-wasm-simd-threaded.jsep.wasm\naa5002b70e789798da263f5f99c62bd3e8fcd0c119258a493c40c180648365fa  runtime/transformers.min.js\n1358aab5ab0a0c76c6b6e91882ecf9267bf582d446db201ee0c8cc31e3889078  speaking-worker.mjs\n";
const MODULES = {"feedback.mjs": "Ly8gRGVzY3JpcHRpdmUgbWVhc3VyZW1lbnRzIG9ubHkuIE5vbmUgb2YgdGhlc2UgaXMgYW4gSUVMVFMgY3JpdGVyaW9uIG1hcmsuCmV4cG9ydCBmdW5jdGlvbiBhdWRpb1N0YXRzKHNhbXBsZXMsIHJhdGUgPSAxNjAwMCkgewogIGNvbnN0IHdpbmRvdyA9IE1hdGgucm91bmQocmF0ZSAqIC4wMyk7CiAgY29uc3Qgcm1zID0gW107CiAgZm9yIChsZXQgaSA9IDA7IGkgKyB3aW5kb3cgPD0gc2FtcGxlcy5sZW5ndGg7IGkgKz0gd2luZG93KSB7CiAgICBsZXQgc3VtID0gMDsKICAgIGZvciAobGV0IGogPSBpOyBqIDwgaSArIHdpbmRvdzsgaisrKSBzdW0gKz0gc2FtcGxlc1tqXSAqIHNhbXBsZXNbal07CiAgICBybXMucHVzaChNYXRoLnNxcnQoc3VtIC8gd2luZG93KSk7CiAgfQogIGNvbnN0IHBlYWsgPSBNYXRoLm1heCgwLCAuLi5ybXMpOwogIGNvbnN0IGdhdGUgPSBNYXRoLm1heCguMDA0LCBwZWFrICogLjA3NSk7CiAgY29uc3QgZmlyc3QgPSBybXMuZmluZEluZGV4KHYgPT4gdiA+PSBnYXRlKTsKICBjb25zdCBsYXN0ID0gcm1zLmZpbmRMYXN0SW5kZXgodiA9PiB2ID49IGdhdGUpOwogIGlmIChmaXJzdCA8IDAgfHwgbGFzdCAtIGZpcnN0IDwgMjkpIHJldHVybiBudWxsOwogIGxldCB2b2ljZWRXaW5kb3dzID0gMCwgcGF1c2VzID0gMCwgcXVpZXQgPSAwOwogIGZvciAobGV0IGkgPSBmaXJzdDsgaSA8PSBsYXN0OyBpKyspIHsKICAgIGlmIChybXNbaV0gPCBnYXRlKSBxdWlldCsrOwogICAgZWxzZSB7CiAgICAgIHZvaWNlZFdpbmRvd3MrKzsKICAgICAgaWYgKHF1aWV0ID49IDM0KSBwYXVzZXMrKzsKICAgICAgcXVpZXQgPSAwOwogICAgfQogIH0KICBpZiAodm9pY2VkV2luZG93cyA8IDEyKSByZXR1cm4gbnVsbDsKICByZXR1cm4geyBzZWNvbmRzOiAobGFzdCAtIGZpcnN0ICsgMSkgKiB3aW5kb3cgLyByYXRlLCBwYXVzZXMgfTsKfQoKY29uc3Qgd29yZHMgPSBzID0+IHMubm9ybWFsaXplKCdORktDJykudG9Mb3dlckNhc2UoKS5yZXBsYWNlQWxsKCfigJknLCAiJyIpLm1hdGNoKC9bYS16XSsoPzonW2Etel0rKSovZykgfHwgW107CmV4cG9ydCBmdW5jdGlvbiB0cmFuc2NyaXB0RmVlZGJhY2socmF3LCBzdGF0cykgewogIGNvbnN0IHRleHQgPSByYXcudHJpbSgpOwogIGNvbnN0IHRva2VucyA9IHdvcmRzKHRleHQpOwogIGlmICghc3RhdHMgfHwgdG9rZW5zLmxlbmd0aCA8IDUgfHwgbmV3IFNldCh0b2tlbnMpLnNpemUgPCA0KSByZXR1cm4gbnVsbDsKICAvLyBObyBwYWNlIGZvciB0aW55IGNsaXBzLiBTVFQgbWlzc2VzIHdvcmRzIGFuZCBhIHNvdW5kLWZsb29yIGlzIG5vdCBzcGVlY2ggZGV0ZWN0aW9uLgogIHJldHVybiB7IHRleHQsIHBhdXNlczogc3RhdHMucGF1c2VzLCBzZWNvbmRzOiBzdGF0cy5zZWNvbmRzLAogICAgcGFjZTogc3RhdHMuc2Vjb25kcyA+PSA1ID8gTWF0aC5yb3VuZCh0b2tlbnMubGVuZ3RoICogNjAgLyBzdGF0cy5zZWNvbmRzKSA6IG51bGwgfTsKfQoKZXhwb3J0IGZ1bmN0aW9uIGdyYW1tYXJTYW1wbGUodGV4dCkgewogIHJldHVybiAodGV4dC5tYXRjaCgvW14uIT9dK1suIT9dKi9nKSB8fCBbXSkubWFwKHMgPT4gcy50cmltKCkpCiAgICAuZmluZChzID0+IHMubGVuZ3RoIDw9IDIyMCAmJiB3b3JkcyhzKS5sZW5ndGggPj0gNSAmJiB3b3JkcyhzKS5sZW5ndGggPD0gMzYpIHx8ICcnOwp9CgovLyBEb24ndCBwcmVzZW50IHZlcnkgZGlmZmVyZW50IG1vZGVsIG91dHB1dCBhcyBhIGZhaXRoZnVsIGNvcnJlY3Rpb24uCmV4cG9ydCBmdW5jdGlvbiBncmFtbWFyU3VnZ2VzdGlvbihzb3VyY2UsIHN1Z2dlc3Rpb24pIHsKICBjb25zdCByZXdyaXR0ZW4gPSBzdWdnZXN0aW9uLnRyaW0oKS5yZXBsYWNlKC9eWyciXXxbJyJdJC9nLCAnJyk7CiAgY29uc3QgYSA9IHdvcmRzKHNvdXJjZSksIGIgPSB3b3JkcyhyZXdyaXR0ZW4pOwogIGlmICghYS5sZW5ndGggfHwgIWIubGVuZ3RoIHx8IHJld3JpdHRlbi5sZW5ndGggPiAyNDApIHJldHVybiBudWxsOwogIGNvbnN0IGRpc3QgPSBBcnJheS5mcm9tKHtsZW5ndGg6IGEubGVuZ3RoICsgMX0sIChfLGkpID0+IEFycmF5LmZyb20oe2xlbmd0aDogYi5sZW5ndGggKyAxfSwgKF8saikgPT4gaSA/IGogPyAwIDogaSA6IGopKTsKICBmb3IobGV0IGk9MTtpPD1hLmxlbmd0aDtpKyspIGZvcihsZXQgaj0xO2o8PWIubGVuZ3RoO2orKykgewogICAgZGlzdFtpXVtqXT1NYXRoLm1pbihkaXN0W2ktMV1bal0rMSxkaXN0W2ldW2otMV0rMSxkaXN0W2ktMV1bai0xXStOdW1iZXIoYVtpLTFdIT09YltqLTFdKSk7CiAgfQogIGNvbnN0IGVkaXRzID0gZGlzdFthLmxlbmd0aF1bYi5sZW5ndGhdOwogIGlmICghZWRpdHMgfHwgZWRpdHMgPiBNYXRoLm1heCgxLCBNYXRoLmZsb29yKGEubGVuZ3RoICogLjI0KSkpIHJldHVybiBudWxsOwogIGNvbnN0IG51bXMgPSBzID0+IHMubWF0Y2goL1xkW1xkLixdKi9nKSB8fCBbXTsKICBpZiAobnVtcyhzb3VyY2UpLmpvaW4oJ3wnKSAhPT0gbnVtcyhyZXdyaXR0ZW4pLmpvaW4oJ3wnKSkgcmV0dXJuIG51bGw7CiAgLy8gTmVnYXRpb24gY2FuIHJldmVyc2UgbWVhbmluZzsgcHJlZmVyIHRvIHNob3cgbm8gc3VnZ2VzdGlvbi4KICBjb25zdCBuZWdhdGl2ZSA9IHMgPT4gL1xiKD86bm90fG5ldmVyfG5vKVxifG4ndFxiL2kudGVzdChzKTsKICBpZiAobmVnYXRpdmUoc291cmNlKSAhPT0gbmVnYXRpdmUocmV3cml0dGVuKSkgcmV0dXJuIG51bGw7CiAgcmV0dXJuIHsgc291cmNlLCByZXdyaXR0ZW4gfTsKfQo=", "speaking-worker.mjs": "aW1wb3J0IHsgZW52LCBwaXBlbGluZSB9IGZyb20gJy4vcnVudGltZS90cmFuc2Zvcm1lcnMubWluLmpzJzsKaW1wb3J0IHsgYXVkaW9TdGF0cywgZ3JhbW1hclNhbXBsZSwgZ3JhbW1hclN1Z2dlc3Rpb24sIHRyYW5zY3JpcHRGZWVkYmFjayB9IGZyb20gJy4vZmVlZGJhY2subWpzJzsKCmNvbnN0IHJvb3QgPSBuZXcgVVJMKCcuLycsIGltcG9ydC5tZXRhLnVybCk7CmVudi5hbGxvd1JlbW90ZU1vZGVscyA9IGZhbHNlOwplbnYuYWxsb3dMb2NhbE1vZGVscyA9IHRydWU7CmVudi5sb2NhbE1vZGVsUGF0aCA9IG5ldyBVUkwoJ21vZGVscy8nLCByb290KS5ocmVmOwplbnYudXNlQnJvd3NlckNhY2hlID0gZmFsc2U7IC8vIFByb3RlY3RlZCByZXNwb25zZXMgbmV2ZXIgcGVyc2lzdCBhY3Jvc3Mgc2Vzc2lvbnMuCmVudi5iYWNrZW5kcy5vbm54Lndhc20ud2FzbVBhdGhzID0gbmV3IFVSTCgncnVudGltZS8nLCByb290KS5ocmVmOwplbnYuYmFja2VuZHMub25ueC53YXNtLm51bVRocmVhZHMgPSAxOwplbnYuYmFja2VuZHMub25ueC53YXNtLnByb3h5ID0gZmFsc2U7CgpsZXQgd2hpc3BlciwgZ3JhbW1hcjsKY29uc3Qgb3B0aW9ucyA9IHsgZGV2aWNlOiAnd2FzbScsIGR0eXBlOiAncTgnLCBsb2NhbF9maWxlc19vbmx5OiB0cnVlIH07CmNvbnN0IHdpbmRvd3MgPSAocGNtLCBzaXplKSA9PiB7CiAgY29uc3QgcGFydHMgPSBbXTsKICBmb3IgKGxldCBpID0gMDsgaSA8IHBjbS5sZW5ndGg7IGkgKz0gc2l6ZSkgcGFydHMucHVzaChwY20uc3ViYXJyYXkoaSwgaSArIHNpemUpKTsKICByZXR1cm4gcGFydHM7Cn07CnNlbGYub25tZXNzYWdlID0gYXN5bmMgKHtkYXRhfSkgPT4gewogIHRyeSB7CiAgICBpZiAoZGF0YS5raW5kID09PSAndHJhbnNjcmliZScpIHsKICAgICAgY29uc3QgeyBwY20gfSA9IGRhdGE7CiAgICAgIGlmICghKHBjbSBpbnN0YW5jZW9mIEZsb2F0MzJBcnJheSkgfHwgcGNtLmxlbmd0aCA+IDE2MDAwICogMTI1KSB0aHJvdyBFcnJvcignaW52YWxpZF9hdWRpbycpOwogICAgICBjb25zdCBzdGF0cyA9IGF1ZGlvU3RhdHMocGNtKTsKICAgICAgaWYgKCFzdGF0cykgcmV0dXJuIHNlbGYucG9zdE1lc3NhZ2UoeyBraW5kOiAnZG9uZScsIHZhbHVlOiBudWxsIH0pOwogICAgICBzZWxmLnBvc3RNZXNzYWdlKHsga2luZDogJ3N0YXR1cycsIHZhbHVlOiB3aGlzcGVyID8gJ0xpc3RlbmluZyBvbiB0aGlzIGRldmljZeKApicgOiAnTG9hZGluZyB0aGUgcHJpdmF0ZSB0cmFuc2NyaXB0aW9uIG1vZGVs4oCmJyB9KTsKICAgICAgd2hpc3BlciB8fD0gYXdhaXQgcGlwZWxpbmUoJ2F1dG9tYXRpYy1zcGVlY2gtcmVjb2duaXRpb24nLCAnWGVub3ZhL3doaXNwZXItdGlueS5lbicsIG9wdGlvbnMpOwogICAgICBjb25zdCB0ZXh0ID0gW107CiAgICAgIC8vIENodW5rIG9ubHkgbG9uZyBzYW1wbGVzLiBTa2lwIHF1aWV0IGNodW5rcyBzbyBzaWxlbmNlIGlzbid0IHRyYW5zY3JpYmVkLgogICAgICBmb3IgKGNvbnN0IHNlZ21lbnQgb2Ygd2luZG93cyhwY20sIDI5ICogMTYwMDApKSB7CiAgICAgICAgaWYgKCFhdWRpb1N0YXRzKHNlZ21lbnQpKSBjb250aW51ZTsKICAgICAgICBjb25zdCByZXNwb25zZSA9IGF3YWl0IHdoaXNwZXIoc2VnbWVudCwgeyBtYXhfbmV3X3Rva2VuczogMTYwIH0pOwogICAgICAgIGlmIChyZXNwb25zZT8udGV4dD8udHJpbSgpKSB0ZXh0LnB1c2gocmVzcG9uc2UudGV4dC50cmltKCkpOwogICAgICB9CiAgICAgIHNlbGYucG9zdE1lc3NhZ2UoeyBraW5kOiAnZG9uZScsIHZhbHVlOiB0cmFuc2NyaXB0RmVlZGJhY2sodGV4dC5qb2luKCcgJyksIHN0YXRzKSB9KTsKICAgIH0gZWxzZSBpZiAoZGF0YS5raW5kID09PSAnZ3JhbW1hcicpIHsKICAgICAgY29uc3Qgc291cmNlID0gZ3JhbW1hclNhbXBsZShTdHJpbmcoZGF0YS50ZXh0IHx8ICcnKS5zbGljZSgwLCA4MDAwKSk7CiAgICAgIGlmICghc291cmNlKSByZXR1cm4gc2VsZi5wb3N0TWVzc2FnZSh7IGtpbmQ6ICdkb25lJywgdmFsdWU6IG51bGwgfSk7CiAgICAgIHNlbGYucG9zdE1lc3NhZ2UoeyBraW5kOiAnc3RhdHVzJywgdmFsdWU6IGdyYW1tYXIgPyAnQ2hlY2tpbmcgdGhlIHNlbGVjdGVkIHNlbnRlbmNl4oCmJyA6ICdMb2FkaW5nIHRoZSBwcml2YXRlIGdyYW1tYXIgbW9kZWzigKYnIH0pOwogICAgICBncmFtbWFyIHx8PSBhd2FpdCBwaXBlbGluZSgndGV4dDJ0ZXh0LWdlbmVyYXRpb24nLCAnVGVYbHlyZS9ncmFtbWFyLXQ1LXNtYWxsLW9ubngnLCBvcHRpb25zKTsKICAgICAgY29uc3QgW3Jlc3BvbnNlXSA9IGF3YWl0IGdyYW1tYXIoYENvcnJlY3QgdGhlIGdyYW1tYXI6ICcke3NvdXJjZX0nYCwgeyBtYXhfbmV3X3Rva2VuczogNzAsIG51bV9iZWFtczogMiB9KTsKICAgICAgc2VsZi5wb3N0TWVzc2FnZSh7IGtpbmQ6ICdkb25lJywgdmFsdWU6IGdyYW1tYXJTdWdnZXN0aW9uKHNvdXJjZSwgcmVzcG9uc2U/LmdlbmVyYXRlZF90ZXh0IHx8ICcnKSB9KTsKICAgIH0gZWxzZSB0aHJvdyBFcnJvcigndW5rbm93bl9yZXF1ZXN0Jyk7CiAgfSBjYXRjaCB7CiAgICBzZWxmLnBvc3RNZXNzYWdlKHsga2luZDogJ2Vycm9yJyB9KTsKICB9Cn07Cg=="};
const STORE = '0GAMcQxlhhy8bFi2';
const BRANCH = 'mufa-ielts-ai-verified-preview';
const PREFIX = 'mufa-ielts-ai/v1/';
const keyTypes = { js: 'application/javascript', mjs: 'application/javascript', json: 'application/json', wasm: 'application/wasm', onnx: 'application/octet-stream' };

export function chooseStore(env) {
  if (env.VERCEL !== '1' || env.VERCEL_ENV !== 'preview' || env.VERCEL_GIT_PROVIDER !== 'github' || env.VERCEL_GIT_COMMIT_REF !== BRANCH) return null;
  const configuredId = env.BLOB_STORE_ID?.replace(/^store_/, '');
  const tokenId = env.BLOB_READ_WRITE_TOKEN?.split('_')[3];
  if (configuredId && configuredId !== STORE || tokenId && tokenId !== STORE || !configuredId && !tokenId) throw Error('wrong_store');
  if (tokenId === STORE) return { token: env.BLOB_READ_WRITE_TOKEN };
  if (!env.VERCEL_OIDC_TOKEN) throw Error('no_project_credential');
  return { storeId: STORE, oidcToken: env.VERCEL_OIDC_TOKEN };
}

export async function seedExact(io, auth, files) {
  if (files.size !== 18 || files.keys().some(key => !validKey(key))) throw Error('manifest');
  const options = { access: 'private', ...auth };
  const inventory = await io.list({ prefix: PREFIX, limit: 100, ...auth });
  if(inventory.hasMore) throw Error('unexpected_existing_asset');
  const known = new Set(inventory.blobs.map(file => file.pathname));
  if ([...known].some(full => !files.has(full.slice(PREFIX.length)))) throw Error('unexpected_existing_asset');
  const verify = async (key, expected) => {
    let result;
    for (let attempt = 0; attempt < 3; attempt++) {
      try { result = await io.get(PREFIX + key, { ...options, useCache: false, headers: { 'accept-encoding': 'identity' } }); }
      catch { if (attempt === 2) throw Error('read_request_failed'); }
      if (result?.stream && result.statusCode === 200) break;
      if (attempt < 2) await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 300));
    }
    if (!result?.stream || result.statusCode !== 200) throw Error('missing_remote_object');
    const hash = createHash('sha256');
    let actualSize = 0;
    try { for await (const part of result.stream) { actualSize += part.length; hash.update(part); } }
    catch { throw Error('read_stream_failed'); }
    if (actualSize !== expected.length || hash.digest('hex') !== expected.sha) throw Error('remote_hash_mismatch');
  };
  for (const [key, expected] of files) if (known.has(PREFIX + key)) await verify(key, expected);
  for (const [key, expected] of files) if (!known.has(PREFIX + key)) {
    const mime = keyTypes[key.split('.').pop()];
    const result = await io.put(PREFIX + key, expected.bytes, { ...options, addRandomSuffix: false, allowOverwrite: false, multipart: expected.length > 5_000_000, contentType: mime });
    if (result.pathname !== PREFIX + key || new URL(result.url).hostname.toLowerCase() !== `${STORE.toLowerCase()}.private.blob.vercel-storage.com`) throw Error('bad_result_destination');
    await verify(key, expected);
  }
}
function validKey(key) { return /^(?:speaking-worker\.mjs|feedback\.mjs|runtime\/[A-Za-z0-9.-]+|models\/(?:TeXlyre\/grammar-t5-small-onnx|Xenova\/whisper-tiny\.en)\/(?:onnx\/)?[A-Za-z0-9_.-]+)$/.test(key) && !!keyTypes[key.split('.').pop()]; }

const RUNTIME_INTEGRITY = 'tsTk4zVjImqdqjS8/AOZg2yNLd1z9S5v+7oUPpXaasDRwEDhB+xnglK1k5cad26lL5/ZIaeREgWWy0bs9y9pPA==';
const revisions = { 'Xenova/whisper-tiny.en': '79fb389fc764e7c395bd330e9531d9d32ada7049', 'TeXlyre/grammar-t5-small-onnx': 'af3c4643569d421e8ac2b815e112c2150e56bf46' };
function download(url,dest) { execFileSync('curl',['--fail','--location','--silent','--retry','2','--max-time','150',url,'-o',dest]); }
async function getModel(key,tmp) {
  const parts = key.split('/');
  const name = parts.slice(1,3).join('/');
  if (!Object.hasOwn(revisions,name)) throw Error('model_name');
  const destination = join(tmp,'model');
  download(`https://huggingface.co/${name}/resolve/${revisions[name]}/${parts.slice(3).join('/')}`,destination);
  return readFile(destination);
}
async function run() {
  const auth = chooseStore(process.env);
  if (!auth) { console.log('IELTS seed: skipped outside the designated Preview.'); return; }
  const files = new Map();
  const text = MANIFEST;
  const tmp = await mkdtemp(join(tmpdir(), 'mufa-ielts-assets-'));
  try {
  const pkg = join(tmp, 'runtime.tgz');
  download('https://registry.npmjs.org/@huggingface/transformers/-/transformers-3.8.1.tgz',pkg);
  if(createHash('sha512').update(await readFile(pkg)).digest('base64') !== RUNTIME_INTEGRITY) throw Error('runtime_hash');
  for (const line of text.trim().split('\n')) {
    const [sha, key] = line.split('  ');
    if (!/^[a-f0-9]{64}$/.test(sha) || !validKey(key) || files.has(key)) throw Error('manifest');
    const bytes = key in MODULES ? Buffer.from(MODULES[key], 'base64') : key.startsWith('runtime/') ? execFileSync('tar',['-xOzf',pkg,'package/dist/'+key.slice(8)],{maxBuffer:100*1024*1024}) : await getModel(key,tmp);
    if (createHash('sha256').update(bytes).digest('hex') !== sha) throw Error('source_hash');
    files.set(key, { bytes, sha, length: bytes.length });
  }
  await seedExact({ get, list, put }, auth, files);
  } finally { await rm(tmp, {recursive:true,force:true}); }
  console.log('IELTS seed: all 18 exact private objects verified.');
}
if (process.argv[1]?.endsWith('/seed-ielts-preview.mjs')) run().catch(error => {
  const safe = new Set(['wrong_store','no_project_credential','manifest','runtime_hash','source_hash','model_name','unexpected_existing_asset','read_request_failed','missing_remote_object','read_stream_failed','remote_hash_mismatch','bad_result_destination']);
  console.error('IELTS seed failed at:', safe.has(error?.message) ? error.message : 'storage_or_source_request');
  process.exitCode = 1;
});
