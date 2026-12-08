'use client';
// Top-down ("camera above the room") interview scene. Pure CSS, no 3D:
// runs on every phone. Reham sits across the desk (her real photo,
// untouched), the candidate sits at the near side showing THEIR own
// photo, kept only on their device. Sizes use % and clamp() so it fits
// any width.
import { useEffect, useState } from 'react';
import useClipVideo from './useClipVideo';

export const PHOTO_KEY = 'mufa-profile-photo';
export function getMyPhoto() { try { return localStorage.getItem(PHOTO_KEY) || ''; } catch (e) { return ''; } }
export function useMyPhoto() {
  const [p, setP] = useState('');
  useEffect(() => {
    setP(getMyPhoto());
    const h = () => setP(getMyPhoto());
    window.addEventListener('mufa-photo', h);
    return () => window.removeEventListener('mufa-photo', h);
  }, []);
  return p;
}

export default function OverheadRoom({ focus = 'carter', subject = '', phase = '', questionNo = 1, totalQuestions = 11, name = 'You', onEnd }) {
  const photo = useMyPhoto();
  const { box, on } = useClipVideo();
  const speaking = focus === 'carter';
  const A = 'clamp(58px, 25%, 112px)';
  return (
    <div className="ovr" role="img" aria-label="Overhead view of the interview room: Reham sits across the desk from you">
      <style>{`
        .ovr { position: relative; width: 100%; aspect-ratio: 1 / 1; max-width: 470px; margin: 0 auto; border-radius: 16px; overflow: hidden; background: repeating-linear-gradient(90deg, #cfae84 0 9%, #c4a176 9% 9.6%); box-shadow: inset 0 0 0 1px rgba(0,0,0,.08); }
        .ovr::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 50% 48%, transparent 42%, rgba(15,23,42,.38) 100%); pointer-events: none; }
        .ovr .rug { position: absolute; left: 12%; right: 12%; top: 10%; bottom: 8%; border-radius: 18px; background: #0f766e22; border: 2px dashed #0f766e55; }
        .ovr .desk { position: absolute; left: 50%; top: 55%; width: 58%; height: 12%; transform: translate(-50%, -50%); border-radius: 12px; background: linear-gradient(#8a5a2e, #5f3717); box-shadow: 0 14px 22px rgba(0,0,0,.45); }
        .ovr .paper { position: absolute; left: 50%; top: 55%; width: 22%; height: 11%; transform: translate(-30%, -50%) rotate(-4deg); background: #fff; border-radius: 2px; box-shadow: 0 2px 5px rgba(0,0,0,.35); }
        .ovr .cup { position: absolute; left: 33%; top: 52%; width: 5%; aspect-ratio: 1; border-radius: 50%; background: #f8fafc; box-shadow: 0 2px 4px rgba(0,0,0,.4); }
        .ovr .seat { position: absolute; left: 50%; transform: translateX(-50%); width: calc(var(--a) * 1.15); height: calc(var(--a) * .8); border-radius: 40% 40% 30% 30%; background: #334155; box-shadow: 0 6px 12px rgba(0,0,0,.45); }
        .ovr .ava { position: absolute; overflow: hidden; left: 50%; transform: translateX(-50%); width: var(--a); height: var(--a); border-radius: 50%; border: 4px solid #fff; background: #94a3b8 center / cover; box-shadow: 0 6px 14px rgba(0,0,0,.5); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 800; }
        .ovr .glow { box-shadow: 0 0 0 5px #2dd4bf, 0 0 28px 10px rgba(45,212,191,.65); animation: ovr-p 1.3s ease-in-out infinite; }
        @keyframes ovr-p { 50% { box-shadow: 0 0 0 7px #5eead4, 0 0 36px 14px rgba(45,212,191,.35); } }
        .ovr .tag { position: absolute; left: 50%; transform: translateX(-50%); background: #0f766e; color: #fff; font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 10px; white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,.4); z-index: 2; }
        .ovr .tag.you { background: #1e293b; }
        .ovr .info { position: absolute; left: 8px; right: 8px; top: 8px; display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; z-index: 3; }
        .ovr .chip { background: rgba(15,23,42,.72); color: #fff; font-size: 10.5px; padding: 3px 8px; border-radius: 10px; max-width: 52%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ovr .endb { background: #dc2626; color: #fff; border: 0; font-weight: 800; font-size: 12px; padding: 6px 11px; border-radius: 10px; cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,.4); }
        .ovr .waves { position: absolute; left: 50%; transform: translateX(-50%); display: flex; gap: 3px; align-items: flex-end; height: 16px; z-index: 2; }
        .ovr .waves i { width: 4px; border-radius: 2px; background: #5eead4; animation: ovw .9s ease-in-out infinite; }
        @keyframes ovw { 0%,100% { height: 4px; } 50% { height: 16px; } }
      `}</style>
      <div style={{ '--a': A, position: 'absolute', inset: 0 }}>
        <div className="rug" />
        <div className="info">
          {onEnd ? <button className="endb" onClick={onEnd} aria-label="End interview">■ End interview</button> : <span />}
          <span className="chip">{subject}{phase ? ` · ${phase}` : ''} · Q{questionNo}/{totalQuestions}</span>
        </div>
        <div className="seat" style={{ top: 'calc(40px + 2%)' }} />
        <div className={`ava ${speaking ? 'glow' : ''}`} style={{ top: 'calc(36px + 2%)', backgroundImage: 'url(/avatars/face512.png)', backgroundPosition: 'center 22%', overflow: 'hidden', transformOrigin: '50% 0', transform: on ? 'translateX(-50%) scale(1.9)' : 'translateX(-50%)', zIndex: on ? 6 : 1, transition: 'transform .45s ease' }}><div ref={box} style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', display: on ? 'block' : 'none' }} /></div>
        <div className="tag" style={{ top: 'calc(36px + 2% + var(--a) + 5px)' }}>Reham, HR interviewer</div>
        {speaking && <div className="waves" style={{ top: 'calc(36px + 2% + var(--a) * .45)', left: 'calc(50% + var(--a) * .62)', transform: 'none' }} aria-hidden="true"><i /><i style={{ animationDelay: '.15s' }} /><i style={{ animationDelay: '.3s' }} /><i style={{ animationDelay: '.45s' }} /></div>}
        <div className="desk" /><div className="paper" /><div className="cup" />
        <div className="seat" style={{ bottom: 'calc(3% + 6px)' }} />
        <div className={`ava ${!speaking ? 'glow' : ''}`} style={{ bottom: '3%', backgroundImage: photo ? `url(${photo})` : 'linear-gradient(135deg,#64748b,#334155)', backgroundPosition: 'center' }}>{!photo && <span style={{ fontSize: 'calc(var(--a) * .38)' }}>{(name || 'Y').slice(0, 1).toUpperCase()}</span>}</div>
        <div className="tag you" style={{ bottom: 'calc(3% + var(--a) + 5px)' }}>{name || 'You'}{!photo ? ' · add your photo' : ''}</div>
      </div>
    </div>
  );
}
