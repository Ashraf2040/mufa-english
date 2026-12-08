// Copy the pdf.js worker into public/ so the in-call PDF viewer can
// load it from the same origin (no CDN dependency at runtime).
// Runs as a postinstall step (Vercel runs `npm install` before build).
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '..', 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.mjs');
const dest = path.join(__dirname, '..', 'public', 'pdf.worker.min.mjs');
try {
  if (!fs.existsSync(src)) { console.log('[copy-pdf-worker] worker not found, skipping'); process.exit(0); }
  fs.copyFileSync(src, dest);
  console.log('[copy-pdf-worker] copied pdf.worker.min.mjs to public/');
} catch (e) {
  console.log('[copy-pdf-worker] failed (PDF viewer will fall back to download-only):', e.message);
}
