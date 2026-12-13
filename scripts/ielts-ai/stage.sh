#!/usr/bin/env bash
# Downloads pinned, public model files at build/setup time only. No user data.
set -euo pipefail
cd "$(dirname "$0")/../.."
root=.ielts-ai-staging/v1
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
for pair in 'Xenova/whisper-tiny.en:79fb389fc764e7c395bd330e9531d9d32ada7049' 'TeXlyre/grammar-t5-small-onnx:af3c4643569d421e8ac2b815e112c2150e56bf46'; do
  repo=${pair%:*}
  rev=${pair#*:}
  while read -r _ dest; do
    prefix="$root/models/$repo/"
    [[ "$dest" == "$prefix"* ]] || continue
    item=${dest#"$prefix"}
    mkdir -p "$stage/$(dirname "$dest")"
    curl --fail --location --silent --show-error --retry 2 --max-time 150 \
      "https://huggingface.co/$repo/resolve/$rev/$item" -o "$stage/$dest"
  done < scripts/ielts-ai/assets.sha256
done
curl --fail --location --silent --show-error --retry 2 --max-time 60 \
  https://registry.npmjs.org/@huggingface/transformers/-/transformers-3.8.1.tgz -o "$stage/runtime.tgz"
# Verify the npm tarball before extracting any runtime files.
SRI=tsTk4zVjImqdqjS8/AOZg2yNLd1z9S5v+7oUPpXaasDRwEDhB+xnglK1k5cad26lL5/ZIaeREgWWy0bs9y9pPA==
[[ $(openssl dgst -sha512 -binary "$stage/runtime.tgz" | openssl base64 -A) == "$SRI" ]]
mkdir -p "$stage/$root/runtime"
for part in transformers.min.js ort-wasm-simd-threaded.jsep.mjs ort-wasm-simd-threaded.jsep.wasm; do
  tar -xOzf "$stage/runtime.tgz" "package/dist/$part" > "$stage/$root/runtime/$part"
done
cp scripts/ielts-ai/assets.sha256 "$stage/assets.sha256"
(cd "$stage" && sha256sum -c assets.sha256)
mkdir -p "$root"
cp -R "$stage/$root/models" "$stage/$root/runtime" "$root/"

cp app/lib/ielts-private/v1/{feedback.mjs,speaking-worker.mjs} "$root/"
