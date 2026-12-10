'use client';

// In-app video player: a YouTube video that plays INSIDE the app — it never
// opens YouTube or any other app. Same embed pattern as the group shared
// videos (.video-wrap, 16:9). No autoplay: the video only starts when the
// user taps play inside the player.
// If a video's owner disabled embedding, YouTube shows its own "unavailable"
// message inside the player; the note below explains it in the app. The app
// never silently sends the user out to watch a video.
export default function VideoPlayer({ id, label, by }) {
  if (!id) return null;
  return (
    <div>
      {label ? <div style={{ fontWeight: 700, marginTop: 8 }}>{label}</div> : null}
      <div className="video-wrap">
        <iframe
          src={`https://www.youtube.com/embed/${id}?rel=0`}
          title={label || 'Video'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
        />
      </div>
      {by ? <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{by} · plays inside the app (free)</div> : null}
      <details style={{ fontSize: 12, marginTop: 4 }} className="muted">
        <summary>Video not playing?</summary>
        Some videos cannot be played inside the app because their owner turned off embedding. That video can only be watched on YouTube itself.
      </details>
    </div>
  );
}
