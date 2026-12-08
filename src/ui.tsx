// Shared controls: speak/mic buttons, function rows and dock tiles, sync pill, deadline banner, Didi's spoken line.
import { createContext, useContext, useEffect, useState } from 'react';
import { AlarmClock, ArrowLeft, CircleAlert, Clock, CloudCheck, Mic, RefreshCw, Volume2, WifiOff } from 'lucide-react';
import { fn, T, type FnId } from './content';
import type { Clip } from './didi/voice';

export type Sync = 'everywhere' | 'waiting' | 'sending' | 'failed';

/** Every 🔊 in the app goes through App, which decides whether it is Didi talking or a card reading its number. */
export const Speak = createContext<(clip: Clip, opts?: { card?: boolean }) => void>(() => {});

export function useCountdown(at: number | null): string {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!at) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [at]);
  if (!at) return '--:--:--';
  const s = Math.max(0, Math.floor((at - now) / 1000));
  return [s / 3600, (s % 3600) / 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
}

export function SpeakButton({ clip, label, card, onSpoke }: { clip: Clip; label: string; card?: boolean; onSpoke?: () => void }) {
  const speak = useContext(Speak);
  return (
    <button type="button" className="speak" aria-label={`${label}: ${T.listen}`}
      onClick={e => { e.stopPropagation(); speak(clip, { card }); onSpoke?.(); }}>
      <Volume2 aria-hidden="true" />
    </button>
  );
}

export type MicState = 'idle' | 'listening' | 'thinking' | 'noSignal';
export function MicButton({ state, onClick }: { state: MicState; onClick: () => void }) {
  const off = state === 'noSignal';
  return (
    <button type="button" className="mic" data-state={state} onClick={off ? undefined : onClick}
      aria-disabled={off || undefined} aria-pressed={state === 'listening'}>
      {off ? <WifiOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
      <span>{state === 'listening' ? T.listening : state === 'thinking' ? T.thinking : off ? T.needSignal : T.talk}</span>
    </button>
  );
}

/** Home: one full-width row per function, picture + Telugu name + 🔊. */
export function Row({ id, onOpen }: { id: FnId; onOpen: (id: FnId) => void }) {
  const f = fn(id), Icon = f.icon;
  return (
    <div className={`row tint-${id}`}>
      <button type="button" className="row-hit" onClick={() => onOpen(id)}>
        <span className="row-ico"><Icon aria-hidden="true" /></span>
        <span className="row-text"><b>{f.te}</b><small lang="en">{f.en}</small></span>
      </button>
      <SpeakButton clip={f.clip} label={f.te} />
    </div>
  );
}

/** Talk and page views: the four functions stay one tap away at the foot of the column. */
export function Dock({ current, onOpen }: { current?: FnId; onOpen: (id: FnId) => void }) {
  return (
    <nav className="dock" aria-label={T.home}>
      {(['policies', 'covered', 'dates', 'sos'] as FnId[]).map(id => {
        const f = fn(id), Icon = f.icon;
        return (
          <button key={id} type="button" className={`dock-tile tint-${id}`} onClick={() => onOpen(id)} aria-current={current === id ? 'page' : undefined}>
            <span className="row-ico"><Icon aria-hidden="true" /></span><b>{f.te}</b>
          </button>
        );
      })}
    </nav>
  );
}

export function HomeButton({ onClick }: { onClick: () => void }) {
  return <button type="button" className="home-btn" onClick={onClick}><ArrowLeft aria-hidden="true" /><span>{T.home}</span></button>;
}

export function SyncPill({ sync, waiting }: { sync: Sync; waiting: number }) {
  const Icon = { everywhere: CloudCheck, waiting: Clock, sending: RefreshCw, failed: CircleAlert }[sync];
  const text = { everywhere: T.syncEverywhere, waiting: T.syncWaiting(waiting), sending: T.syncSending, failed: T.syncFailed }[sync];
  return (
    <div className={`pill pill-${sync}`} role="status">
      <Icon aria-hidden="true" className={sync === 'sending' ? 'spin' : undefined} />
      <span>{text}</span>
    </div>
  );
}

/** A changed deadline stays lit until the family has noticed it (hover, focus or 🔊). */
export function DeadlineBanner({ at }: { at: number }) {
  const left = useCountdown(at);
  const [noticed, setNoticed] = useState(false);
  return (
    <div className="banner" data-lit={!noticed || undefined} onPointerEnter={() => setNoticed(true)} onFocus={() => setNoticed(true)}>
      <AlarmClock aria-hidden="true" className="banner-ico" />
      <span className="banner-text">{T.bannerLead}</span>
      <b className="num">{left}</b>
      <SpeakButton clip="num_72h" card label={T.bannerLead} onSpoke={() => setNoticed(true)} />
    </div>
  );
}

/** What Didi is saying right now, as a speech bubble pointing back at her. */
export function Said({ text, clip, as: Tag = 'p' }: { text: string; clip?: Clip; as?: 'p' | 'h1' }) {
  return (
    <div className="said" aria-live="polite">
      <Tag className="said-text">{text}</Tag>
      {clip && <SpeakButton clip={clip} label={T.didi} />}
    </div>
  );
}
