// Shared material stage: renders a shared PDF with pdf.js (free,
// client-side) with prev/next page controls, and offers a shared
// PowerPoint (.pptx) as a downloadable file.
//
// Honest limits, shown in the UI:
//  - PDF pages render for everyone and the page number stays in sync.
//  - PowerPoint slides do NOT render natively in the browser — there is
//    no free reliable client-side .pptx renderer. The file is shared so
//    everyone can download it, and the sharer presents the slides with
//    Share screen instead.
'use client';
import { useEffect, useRef, useState } from 'react';

let pdfjsPromise = null;
function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import('pdfjs-dist').then((mod) => {
      const lib = mod.default || mod;
      // Worker copied into public/ by scripts/copy-pdf-worker.js.
      lib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      return lib;
    });
  }
  return pdfjsPromise;
}

export default function MaterialStage({ material, bytes, isOwner, onPage, onStop, canvasRef }) {
  const canvas = useRef(null);
  const docRef = useRef(null);
  const [totalPages, setTotalPages] = useState(0);
  const [pdfError, setPdfError] = useState('');
  const [rendering, setRendering] = useState(false);
  const page = material?.page || 1;

  useEffect(() => { if (canvasRef) canvasRef.current = canvas.current; return () => { if (canvasRef) canvasRef.current = null; }; }, [canvasRef]);

  // Load the PDF document when the bytes arrive.
  useEffect(() => {
    docRef.current = null;
    setTotalPages(0);
    setPdfError('');
    if (!material || material.kind !== 'pdf' || !bytes) return;
    let dead = false;
    loadPdfjs().then((lib) => {
      if (dead) return;
      lib.getDocument({ data: bytes.slice(0) }).promise.then((doc) => {
        if (dead) return;
        docRef.current = doc;
        setTotalPages(doc.numPages);
      }).catch(() => { if (!dead) setPdfError('This PDF could not be opened in the viewer. Everyone can still download it below.'); });
    }).catch(() => { if (!dead) setPdfError('The PDF viewer could not load. Everyone can still download the file below.'); });
    return () => { dead = true; };
  }, [material?.id, bytes]);

  // Render the current page.
  useEffect(() => {
    const doc = docRef.current;
    const c = canvas.current;
    if (!doc || !c || material?.kind !== 'pdf') return;
    let dead = false;
    setRendering(true);
    doc.getPage(Math.min(Math.max(1, page), doc.numPages)).then((p) => {
      if (dead) return;
      const viewport = p.getViewport({ scale: 1.4 });
      c.width = viewport.width;
      c.height = viewport.height;
      const ctx = c.getContext('2d');
      p.render({ canvasContext: ctx, viewport }).promise.then(() => { if (!dead) setRendering(false); });
    }).catch(() => { if (!dead) setRendering(false); });
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, totalPages, material?.id]);

  if (!material) return null;

  if (material.receiving) {
    return (
      <div style={{ textAlign: 'center', padding: 24 }}>
        <p><b>Receiving “{material.name}” from {material.ownerName}…</b></p>
        <p className="muted">{material.progress || 0}% — please wait a moment.</p>
        <div style={{ height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden', maxWidth: 320, margin: '0 auto' }}><i style={{ display: 'block', height: '100%', width: `${material.progress || 0}%`, background: '#0f766e' }} /></div>
      </div>
    );
  }

  return (
    <div>
      <p style={{ margin: '0 0 8px' }}><b>📄 {material.name}</b> <span className="muted">— shared by {material.ownerName}</span></p>
      {material.kind === 'pdf' && (
        <>
          {pdfError && <div className="error">{pdfError}</div>}
          <canvas ref={canvas} style={{ width: '100%', borderRadius: 12, border: '1px solid var(--line)', background: '#fff', display: 'block' }} />
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', marginTop: 10 }}>
            <button className="btn ghost btn-sm" disabled={page <= 1 || !isOwner} onClick={() => onPage(page - 1)}>← Prev page</button>
            <span style={{ fontWeight: 700 }}>Page {page}{totalPages ? ` of ${totalPages}` : ''}</span>
            <button className="btn ghost btn-sm" disabled={(totalPages && page >= totalPages) || !isOwner} onClick={() => onPage(page + 1)}>Next page →</button>
            {rendering && <span className="small">Loading page…</span>}
          </div>
          {!isOwner && <p className="small center">Only {material.ownerName} turns the pages — your view follows along.</p>}
        </>
      )}
      {material.kind === 'file' && (
        <div className="notice" style={{ margin: '8px 0' }}>
          <b>PowerPoint slides don&apos;t render in the browser.</b> There is no free, reliable way to show .pptx slides as pages here, so this file is shared for everyone to download — and the sharer can present the slides live with <b>Share screen</b> instead.
          <div style={{ marginTop: 10 }}>
            {material.url
              ? <a className="btn" style={{ textDecoration: 'none' }} href={material.url} download={material.name}>⬇ Download {material.name}</a>
              : <span className="muted">Download link is being prepared…</span>}
          </div>
        </div>
      )}
      {material.kind === 'pdf' && material.url && (
        <p className="small center" style={{ marginTop: 8 }}><a href={material.url} download={material.name}>Download the PDF</a></p>
      )}
      {isOwner && <div style={{ textAlign: 'center', marginTop: 8 }}><button className="btn danger btn-sm" onClick={onStop}>Stop sharing this material</button></div>}
    </div>
  );
}
