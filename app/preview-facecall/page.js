'use client';
// TEMPORARY design preview page (deleted before shipping).
import FaceCall from '../components/FaceCall';
export default function Preview() {
  return (
    <div style={{ maxWidth: 640, margin: '20px auto', padding: '0 12px' }}>
      <h3 style={{ margin: '0 0 8px' }}>Listening state</h3>
      <FaceCall speaking={false} />
      <h3 style={{ margin: '18px 0 8px' }}>Speaking state</h3>
      <FaceCall speaking={true} />
    </div>
  );
}
