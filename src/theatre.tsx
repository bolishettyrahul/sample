// Network theatre: the judge-facing panel (question_answers.md Round 3 Q6). Deliberately outside the product's world:
// dark, English, docked under the stage. Toggles connectivity and shows the outbox, SMS payload and ACK.
import { Fragment, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AudioLines, ChevronUp, Clapperboard, Cloud, Radio, School, WifiOff } from 'lucide-react';
import type { Net } from './cards';
import type { TurnLog } from './live/session';

export interface OutItem { id: string; label: string; state: 'waiting' | 'sending' | 'sent' | 'failed' }
export interface SmsLog { payload: string; ack: boolean }
type Mode = 'scripted' | 'live';
type Panel = 'outbox' | 'turns' | null;

const DIDI_MODES: { id: Mode; label: string; icon: typeof Clapperboard }[] = [
  { id: 'scripted', label: 'Scripted', icon: Clapperboard },
  { id: 'live', label: 'Live', icon: AudioLines },
];
const DIDI_IDS = DIDI_MODES.map(m => m.id);
const MODES: { id: Net; label: string; icon: typeof Cloud; hint: string }[] = [
  { id: 'online', label: 'Online', icon: Cloud, hint: 'mobile data; Didi live' },
  { id: 'hub', label: 'Campus hub', icon: School, hint: 'Trust campus Wi-Fi; uploads drain' },
  { id: 'sms', label: 'SMS only', icon: Radio, hint: 'no data, GSM works' },
  { id: 'offline', label: 'Offline', icon: WifiOff, hint: 'nothing gets out' },
];
const NET_IDS = MODES.map(m => m.id);

function onRadioKey<T extends string>(e: ReactKeyboardEvent<HTMLButtonElement>, ids: readonly T[], current: T, select: (id: T) => void) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault();
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
  const idx = ids.indexOf(current);
  const next = ((idx < 0 ? 0 : idx) + step + ids.length) % ids.length;
  select(ids[next]);
  e.currentTarget.closest('[role="radiogroup"]')?.querySelectorAll<HTMLButtonElement>('[role="radio"]').item(next)?.focus();
}

const latencyCls = (ms?: number) => (ms === undefined ? undefined : ms < 800 ? 'th-ok' : ms <= 1500 ? 'th-warn' : 'th-bad');

export function Theatre({ net, setNet, outbox, sms, failNext, setFailNext, lite, setLite, onIntro, mode, setMode, liveKind, turns }: {
  net: Net; setNet: (n: Net) => void; outbox: OutItem[]; sms: SmsLog[]; failNext: boolean; setFailNext: (b: boolean) => void;
  lite: boolean; setLite: (b: boolean) => void; onIntro: () => void;
  mode: Mode; setMode: (m: Mode) => void; liveKind: string; turns: TurnLog[];
}) {
  const [open, setOpen] = useState<Panel>(null);
  const outboxBtn = useRef<HTMLButtonElement>(null);
  const turnsBtn = useRef<HTMLButtonElement>(null);

  if (mode !== 'live' && open === 'turns') setOpen(null);
  const pickMode = (m: Mode) => {
    if (m !== 'live' && open === 'turns') setOpen(null);
    setMode(m);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      const btn = open === 'turns' ? turnsBtn.current : outboxBtn.current;
      setOpen(null);
      btn?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const waiting = outbox.filter(o => o.state !== 'sent').length;
  const recent = turns.slice(-12).reverse();

  return (
    <aside className="theatre" aria-label="Network theatre (for judges, not part of the app)">
      {open === 'outbox' && (
        <div className="th-log">
          <section>
            <h2>Outbox</h2>
            {outbox.length ? <ul>{outbox.map(o => <li key={o.id} data-state={o.state}><span>{o.label}</span><em>{o.state}</em></li>)}</ul> : <p>Empty</p>}
          </section>
          <section>
            <h2>SMS channel</h2>
            {sms.length ? <ul>{sms.map(s => <li key={s.payload}><code>{s.payload}</code><em>{s.ack ? `ACK ✓ ${s.payload.split('|')[7].slice(0, 8)}` : 'awaiting ACK'}</em></li>)}</ul> : <p>No SMS sent</p>}
            <p className="th-note">Format: SS1|C|dev|hh|policy|event|time|op_id|hmac8 · HMAC is a demo stand-in</p>
          </section>
        </div>)}
      {open === 'turns' && (
        <div className="th-log th-turns">
          <h2>Live turns</h2>
          {recent.length ? (
            <table className="th-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">First audio</th>
                  <th scope="col">Tools</th>
                  <th scope="col">Watcher</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(t => (
                  <tr key={t.id}>
                    <td>{t.id}</td>
                    <td className={latencyCls(t.latencyMs)}>{t.latencyMs === undefined ? '—' : `${t.latencyMs} ms`}</td>
                    <td>
                      {t.tools.length ? t.tools.map((tl, i) => (
                        <Fragment key={i}>
                          {i > 0 && ', '}
                          <code>{tl.name}</code> {tl.ok ? '✓' : '✗'}
                        </Fragment>
                      )) : '—'}
                    </td>
                    <td className={t.trips.length ? 'th-bad' : 'th-ok'} title={t.trips.length ? t.trips.join(', ') : undefined}>
                      {t.trips.length ? `${t.trips.length} trip${t.trips.length > 1 ? 's' : ''}` : 'clean'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p>No live turns yet. Switch to Live and tap Didi.</p>}
        </div>)}
      <div className="th-bar">
        <b className="th-title">Network theatre</b>
        <div className="th-seg" role="radiogroup" aria-label="Didi mode">
          {DIDI_MODES.map(m => (
            <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} tabIndex={mode === m.id ? 0 : -1}
              onClick={() => pickMode(m.id)} onKeyDown={e => onRadioKey(e, DIDI_IDS, mode, pickMode)}>
              <m.icon aria-hidden="true" />{m.label}
              {m.id === 'live' && mode === 'live' && liveKind && liveKind !== 'idle' && <> <em className="th-kind">· {liveKind}</em></>}
            </button>))}
        </div>
        <div className="th-seg" role="radiogroup" aria-label="Connection">
          {MODES.map(m => (
            <button key={m.id} type="button" role="radio" aria-checked={net === m.id} tabIndex={net === m.id ? 0 : -1}
              title={m.hint} onClick={() => setNet(m.id)} onKeyDown={e => onRadioKey(e, NET_IDS, net, setNet)}>
              <m.icon aria-hidden="true" />{m.label}
            </button>))}
        </div>
        <button ref={outboxBtn} type="button" className="th-btn" aria-expanded={open === 'outbox'}
          onClick={() => setOpen(o => (o === 'outbox' ? null : 'outbox'))}>
          Outbox {waiting ? `· ${waiting} waiting` : '· clear'}{sms.length ? ` · SMS ${sms.length}` : ''}
          <ChevronUp aria-hidden="true" data-open={open === 'outbox' || undefined} />
        </button>
        <span className="th-sep" />
        {mode === 'live' && (
          <button ref={turnsBtn} type="button" className="th-btn" aria-expanded={open === 'turns'}
            onClick={() => setOpen(o => (o === 'turns' ? null : 'turns'))}>
            Turns · {turns.length}<ChevronUp aria-hidden="true" data-open={open === 'turns' || undefined} />
          </button>)}
        <button type="button" className="th-btn" aria-pressed={failNext} onClick={() => setFailNext(!failNext)}>Fail next send</button>
        <button type="button" className="th-btn" aria-pressed={lite} onClick={() => setLite(!lite)}>Lite motion</button>
        <button type="button" className="th-btn" onClick={onIntro}>Replay intro</button>
      </div>
    </aside>
  );
}
