// Premium MUFA-branded printable report.
// Rendered inside a modal; the Print button calls window.print() and
// print CSS hides the app navigation.
// The modal is only rendered while a report is open (parent renders it
// conditionally), so closing unmounts it completely from the DOM.
// Privacy: the report shows the learner's NAME only — never their email.
// Wording: the verdict line is based on the real score passed in.
export function Report({ title, user, score, rows, strengths, improvements, tips, footer, onClose }) {
  const date = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const verdict =
    typeof score !== 'number' ? null
    : score >= 85 ? 'Excellent — you have really mastered this.'
    : score >= 70 ? 'Good work — a solid result.'
    : score >= 50 ? 'Developing — good effort, keep practising to improve.'
    : 'A good start — listen and practise again, then retake it.';
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div className="report">
          <div className="center">
            <div style={{ fontSize: 26, fontWeight: 900, color: '#0f766e' }}>MUFA <span style={{ color: '#fb7185' }}>English</span></div>
            <div className="small">Learn English with Reham — Premium Report</div>
            <h2>{title}</h2>
            {verdict && <p style={{ fontWeight: 700, color: '#0f766e' }}>{verdict}</p>}
          </div>
          <table>
            <tbody>
              <tr><th>Learner</th><td>{user?.name || 'Learner'}</td></tr>
              <tr><th>Date</th><td>{date}</td></tr>
              {rows.map((r, i) => (
                <tr key={i}><th>{r[0]}</th><td>{r[1]}</td></tr>
              ))}
            </tbody>
          </table>
          {strengths?.length ? (<><h3>Strengths</h3><ul>{strengths.map((s, i) => <li key={i}>{s}</li>)}</ul></>) : null}
          {improvements?.length ? (<><h3>To Improve</h3><ul>{improvements.map((s, i) => <li key={i}>{s}</li>)}</ul></>) : null}
          {tips?.length ? (<><h3>Reham&apos;s Tips</h3><ul>{tips.map((s, i) => <li key={i}>{s}</li>)}</ul></>) : null}
          <p className="small center">{footer || 'Keep practising every day — small steps, big English. — Reham, your coach'}</p>
          <div className="no-print" style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <button className="btn block" onClick={() => window.print()}>Print / Save as PDF</button>
            <button className="btn ghost" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
