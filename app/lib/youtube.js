// Extract a YouTube video ID from a watch / youtu.be / embed / Shorts /
// live URL. Returns the ID or null. Same rule as the local youtubeId()
// helper in app/page.js, extended to Shorts and live URLs — the admin
// video-replace form uses this one so a pasted Shorts link works too.
export function youtubeId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}
