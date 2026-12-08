// B · Hearth desktop prototype: Didi in the doorway (left), one column (right), network theatre underneath for judges.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { House } from 'lucide-react';
import { Didi, type DidiApi, type Mood } from './didi/Didi';
import { hush, initAudio, play, preload, type Clip } from './didi/voice';
import { fn, T, V, type FnId } from './content';
import { Speak, MicButton, Said, SyncPill, type MicState, type Sync } from './ui';
import { Muggu, ThresholdBack, ThresholdFront, type Floor } from './threshold';
import type { CardId, Claim, Net } from './cards';
import { HomeCol, NormalCol, PageCol, TalkCol, type Line, type View } from './columns';
import { Theatre, type OutItem, type SmsLog } from './theatre';
import { createLiveSession, type LiveSession, type LiveState, type TurnLog } from './live/session';
import { LivePill, pillPreview } from './live/LivePill';
import { LiveConsent, hasLiveConsent } from './live/LiveConsent';
import { requestGen, type Gen } from './a2ui/GenPanel';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
class Cancelled extends Error {}
const line = (clip: Clip): Line => ({ text: V[clip], clip });
const hex = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const smsPayload = () => {
  const d = new Date(), p = (n: number) => String(n).padStart(2, '0');
  const t = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}`;
  return `SS1|C|d7f2|hh0412|PMFBY-R26-0091|CROP_LOSS|${t}|${crypto.randomUUID()}|${hex(4)}`;
};

// Live (Gemini) mode. Tokens the model can show map onto the cards that exist; a token without a card is ignored and logged.
type Mode = 'scripted' | 'live';
const LIVE_CARD: Record<string, CardId> = { '⟦card:deadline⟧': 'deadline', '⟦card:policy.crop⟧': 'policy', '⟦card:checklist⟧': 'checklist' };

export default function App() {
  const [phase, setPhase] = useState<'intro' | 'docked'>('intro');
  const [view, setView] = useState<View>({ kind: 'home' });
  const [said, setSaid] = useState<Line | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [feed, setFeed] = useState<CardId[]>([]);
  const [active, setActive] = useState<CardId | null>(null);
  const [gen, setGen] = useState<Gen | null>(null);   // A2UI spike: the generated panel
  const genSeq = useRef(0);
  const [mic, setMic] = useState<MicState>('idle');
  const [floor, setFloor] = useState<Floor>('draw');
  const [net, setNetState] = useState<Net>('online');
  const [claim, setClaim] = useState<Claim | null>(null);
  const [sms, setSms] = useState<SmsLog[]>([]);
  const [failNext, setFailNext] = useState(false);
  const [lite, setLiteState] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [mode, setModeState] = useState<Mode>(() => (new URLSearchParams(location.search).get('live') === '1' ? 'live' : 'scripted'));
  const [liveState, setLiveState] = useState<LiveState>({ kind: 'idle' });
  const [turns, setTurns] = useState<TurnLog[]>([]);
  const [asking, setAsking] = useState(false);   // the one-time consent sheet
  const [pillFixture] = useState(() => pillPreview(new URLSearchParams(location.search).get('pill')));   // dev: ?live=1&pill=<state>
  const didi = useRef<DidiApi>(null);
  const flow = useRef(0);
  const live = useRef({ net, claim, failNext });
  live.current = { net, claim, failNext };
  const normal = net === 'sms' || net === 'offline';

  const mood = (m: Mood) => didi.current?.setMood(m);
  const say = useCallback((clip: Clip, m?: Mood) => { if (m) didi.current?.setMood(m); setSaid(line(clip)); return play(clip); }, []);
  const patch = (p: Partial<Claim>) => setClaim(c => (c ? { ...c, ...p } : c));

  // Live session: its hooks call straight into the same setters the scripted flows use. Created once, on first use.
  const liveRef = useRef<LiveSession | null>(null);
  const prevKind = useRef<LiveState['kind']>('idle');
  const liveSession = () => (liveRef.current ??= createLiveSession({
    onState: s => {
      const was = prevKind.current; prevKind.current = s.kind;
      setLiveState(s);
      setFloor(s.kind === 'live' ? 'listen' : s.kind === 'connecting' ? 'think' : 'idle');
      if (s.kind === 'live' && was !== 'live' && was !== 'reconnecting') { setView({ kind: 'talk' }); setFeed([]); setActive(null); setSaid(null); setHeard(null); setGen(null); }
    },
    onCaption: text => setSaid({ text }),
    onHeard: setHeard,
    onMood: m => didi.current?.setMood(m),
    onTool: call => {
      if (call.name === 'open_page') { setView({ kind: 'page', fn: call.page }); return; }
      if (call.name === 'show_ui') {   // A2UI spike: the newest request wins; an older answer arriving late is dropped
        const me = ++genSeq.current;
        setView({ kind: 'talk' }); setGen({ kind: 'loading' });
        void requestGen(call.what, call.facts).then(g => { if (me === genSeq.current) setGen(g); });
        return;
      }
      const id = LIVE_CARD[call.card];
      if (!id) { console.info('[live] card token has no card yet:', call.card); return; }
      if (id === 'deadline' || id === 'checklist') setClaim(c => c ?? { deadlineAt: Date.now() + 72 * 3600e3, photos: 'none', inform: 'none' });
      setView({ kind: 'talk' }); setFeed(f => (f.includes(id) ? f : [...f, id])); setActive(id);
    },
    onTurn: log => setTurns(t => (t.some(x => x.id === log.id) ? t.map(x => (x.id === log.id ? log : x)) : [...t, log])),
  }));
  useEffect(() => () => liveRef.current?.stop('user'), []);
  const liveBusy = liveState.kind === 'connecting' || liveState.kind === 'live' || liveState.kind === 'reconnecting';

  /** Run a scripted beat sequence; starting another one (or tapping elsewhere) cancels this one at its next step. */
  const run = useCallback(async (script: (step: (ms: number) => Promise<void>) => Promise<void>) => {
    const me = ++flow.current;
    const step = async (ms: number) => { await sleep(ms); if (me !== flow.current) throw new Cancelled(); };
    try { await initAudio(); await script(step); } catch (e) { if (!(e instanceof Cancelled)) throw e; }
  }, []);
  const interrupt = () => { flow.current++; hush(); setMic('idle'); setFloor('idle'); didi.current?.present(false); };

  const runIntro = () => run(async step => {
    if (phase !== 'intro') setPhase('intro');
    setFloor('draw'); setSaid(null); mood('happy');
    preload('intro', 'ask');
    await step(500); await say('intro', 'reassuring'); await step(300);
    setPhase('docked'); setView({ kind: 'home' }); mood('neutral');
    await step(700); await say('ask'); setFloor('idle');
  });

  // The demo's crop-loss beats (question_answers.md Round 5 Q6). `heard`: she listened first (mic) vs a tap on the event.
  const runCrop = (heardFirst: boolean) => run(async step => {
    preload('crop', 'photos', 'num_72h');
    if (live.current.net === 'sms' || live.current.net === 'offline') {   // no voice offline: the cached claim cards only
      setClaim({ deadlineAt: Date.now() + 72 * 3600e3, photos: 'none', inform: 'none' });
      setView({ kind: 'home' }); mood('concerned'); return;
    }
    setView({ kind: 'talk' }); setFeed([]); setActive(null); setSaid(null); setHeard(null);
    if (heardFirst) {
      setMic('listening'); setFloor('listen'); mood('neutral'); await step(1600);
      setHeard(T.familyCrop);
    }
    setMic('thinking'); setFloor('think'); mood('thinking'); setFeed(['loading']); await step(1200);
    setMic('idle'); setFloor('idle'); setFeed([]);
    setClaim({ deadlineAt: Date.now() + 72 * 3600e3 - 2 * 60e3, photos: 'none', inform: 'none' });
    mood('concerned');                                                      // 72 h is not under 6 h, so not "worried"
    const speech = say('crop');
    await step(4200);                                                       // as she says "on this card…"
    setFeed(['deadline']); setActive('deadline'); didi.current?.present(true);
    await speech; await step(0); didi.current?.present(false);
    await step(400); setFeed(f => [...f, 'policy']); setActive('policy'); mood('reassuring');
    await step(2400); setFeed(f => [...f, 'checklist']); setActive('checklist');
    await say('photos', 'neutral');
  });

  const takePhoto = () => run(async step => {
    patch({ photos: 'saved' });
    setFeed(f => [...f.filter(c => c !== 'photos'), 'photos']); setActive('photos');
    if (live.current.net === 'online') { await say('photos_saved', 'reassuring'); await step(300); }
    setFeed(f => (f.includes('inform') ? f : [...f, 'inform'])); setActive('inform');
  });

  const inform = () => run(async step => {
    const n = live.current.net;
    if (n === 'offline') { patch({ inform: 'queued' }); return; }
    patch({ inform: 'sending' });
    const payload = n === 'sms' ? smsPayload() : null;
    if (payload) setSms(s => [...s, { payload, ack: false }]);
    await step(n === 'sms' ? 1800 : 1200);
    if (live.current.failNext) {
      setFailNext(false); patch({ inform: 'failed' });
      await say('send_failed', 'apologetic'); return;
    }
    patch({ inform: 'acked' });                                             // "sent" only after the ACK
    if (payload) setSms(s => s.map(x => (x.payload === payload ? { ...x, ack: true } : x)));
    await say('sms_sent', 'reassuring');
  });

  const uploadPhotos = () => run(async step => {
    patch({ photos: 'uploading' });
    setFeed(f => (f.includes('photos') ? f : [...f, 'photos'])); setActive('photos');
    await step(2600);
    patch({ photos: 'sent' });
  });

  // Connectivity changes (the theatre). Leaving data: cached notice + normal mode. Data back: she offers, never jumps in.
  const setNet = (next: Net) => {
    const was = live.current.net, wasNormal = was === 'sms' || was === 'offline', nowNormal = next === 'sms' || next === 'offline';
    setNetState(next);
    live.current.net = next;
    if (nowNormal && !wasNormal) {
      liveRef.current?.stop('offline');
      interrupt(); mood('neutral');
      setView(v => (v.kind === 'talk' ? { kind: 'home' } : v));
      void play(next === 'sms' ? 'offline_sms' : 'offline');
    } else if (!nowNormal && wasNormal) {
      setView(live.current.claim ? { kind: 'talk' } : { kind: 'home' });
      if (live.current.claim) setFeed(f => (f.length ? f : ['deadline', 'checklist', 'inform']));
      void say('back_online', 'happy');
    }
    const c = live.current.claim;
    if (c?.inform === 'queued' && next !== 'offline') setTimeout(inform, 600);
    if (c && c.photos === 'saved' && next === 'hub') setTimeout(uploadPhotos, 900);
  };

  // Photos delivered and the insurer informed: the claim packet is ready.
  const packetReady = claim?.photos === 'sent' && claim.inform === 'acked';
  useEffect(() => {
    if (!packetReady) return;
    setFeed(f => (f.includes('packet') ? f : [...f, 'packet'])); setActive('packet');
    void say('packet', 'happy');
  }, [packetReady, say]);

  const open = (id: FnId) => {
    interrupt();
    if (id === 'sos' && view.kind === 'page' && view.fn === 'sos') return;
    setView({ kind: 'page', fn: id });
    if (!normal && !liveBusy) void say(fn(id).page, id === 'sos' ? 'reassuring' : 'neutral');
  };
  const goHome = () => { interrupt(); setView({ kind: 'home' }); setSaid(line('ask')); mood('neutral'); };
  const onEvent = (e: keyof typeof T.events) => {
    if (e === 'crop') { void runCrop(false); return; }
    interrupt(); setView({ kind: 'talk' }); setHeard(null); setFeed(['notInDemo']); setActive('notInDemo');
    void say('not_in_demo', 'apologetic');
  };
  const onSay = (clip: Clip, m?: 'concerned') => { if (!normal) void say(clip, m); else if (m) mood(m); };
  const startLive = () => { interrupt(); void liveSession().start(); };
  const talk = () => {
    if (normal) return;
    if (mode === 'live') { if (liveBusy) liveSession().stop('user'); else if (!hasLiveConsent()) setAsking(true); else startLive(); return; }
    void runCrop(true);
  };
  const setMode = (m: Mode) => { if (m === 'scripted') { liveRef.current?.stop('user'); setAsking(false); } setModeState(m); };
  const setLite = (on: boolean) => { setLiteState(on); didi.current?.setLite(on); };

  const speak = useCallback((clip: Clip, o?: { card?: boolean }) => {
    if (!o?.card) { void play(clip); return; }
    didi.current?.present(true);
    void play(clip, { didi: false }).then(() => didi.current?.present(false));
  }, []);

  const outbox = useMemo<OutItem[]>(() => {
    if (!claim) return [];
    const items: OutItem[] = [];
    const ph = { none: null, saved: 'waiting', uploading: 'sending', sent: 'sent' } as const;
    const inf = { none: null, queued: 'waiting', sending: 'sending', acked: 'sent', failed: 'failed' } as const;
    if (ph[claim.photos]) items.push({ id: 'photos', label: 'Crop photos ×3 (tus upload, 64 KB chunks)', state: ph[claim.photos]! });
    if (inf[claim.inform]) items.push({ id: 'inform', label: `Crop-loss intimation (${net === 'sms' ? 'SMS' : 'HTTPS'})`, state: inf[claim.inform]! });
    return items;
  }, [claim, net]);
  const waiting = outbox.filter(o => o.state === 'waiting' || o.state === 'failed').length;
  const sync: Sync = outbox.some(o => o.state === 'failed') ? 'failed' : outbox.some(o => o.state === 'sending') ? 'sending' : waiting ? 'waiting' : 'everywhere';

  const act = { takePhoto: () => void takePhoto(), inform: () => void inform() };
  const common = { claim, net, act, onOpen: open };
  const liveMic: MicState = liveState.kind === 'connecting' ? 'thinking' : liveState.kind === 'live' ? 'listening' : 'idle';
  const micShown: MicState = mode === 'live' ? liveMic : mic;
  const micState: MicState = normal ? 'noSignal' : micShown;

  return (
    <Speak.Provider value={speak}>
      <div className="app" data-phase={phase} data-view={view.kind} data-normal={normal || undefined} data-lite={lite || undefined}
        data-live={mode === 'live' ? liveState.kind : undefined} data-live-turns={mode === 'live' ? turns.length : undefined}>
        <header className="top">
          <button type="button" className="brand" onClick={goHome} aria-label={`${T.app} · ${T.home}`}>
            <b>{T.app}</b><small>{T.trust}</small>
          </button>
          <span className="sample" title="Sample family, not real data"><span>{T.sample}</span><small lang="en">sample data</small></span>
          <span className="top-gap" />
          {phase === 'docked' && view.kind !== 'home' && <button type="button" className="home-btn" onClick={goHome}><House aria-hidden="true" /><span>{T.home}</span></button>}
          {mode === 'live' && <LivePill state={pillFixture ?? liveState} />}
          {phase === 'docked' && <SyncPill sync={sync} waiting={waiting} />}
        </header>

        {phase === 'docked' && <div className="panel panel-back"><ThresholdBack /></div>}
        <Didi ref={didi} framing={phase === 'intro' ? 'full' : 'waist'} listening={micShown === 'listening'} label={T.tapDidi}
          onTap={() => { if (phase === 'docked') talk(); }} />
        {phase === 'docked' && <div className="panel panel-front" aria-hidden="true"><ThresholdFront floor={normal ? 'idle' : floor} /></div>}

        {phase === 'intro'
          ? <div className="intro">
              <div className="intro-floor" aria-hidden="true"><Muggu state={floor} /></div>
              {said && <div className="intro-said"><Said text={said.text} clip={said.clip} /></div>}
              <button type="button" className="primary big-cta" onClick={() => void runIntro()}>{T.meet}</button>
            </div>
          : <>
              <div className="slot-mic"><MicButton state={micState} onClick={talk} /></div>
              <main className="col" key={view.kind === 'page' ? view.fn : view.kind}>
                {normal
                  ? <NormalCol {...common} view={view} onEvent={onEvent} onSay={onSay} />
                  : view.kind === 'home' ? <HomeCol {...common} said={said ?? line('ask')} />
                  : view.kind === 'talk' ? <TalkCol {...common} said={said} heard={heard} listening={micShown === 'listening'} feed={feed} active={active} onPick={setActive} gen={gen} />
                  : <PageCol {...common} fn={view.fn} onEvent={onEvent} onSay={onSay} />}
              </main>
            </>}

        <LiveConsent open={asking} onAnswer={ok => { setAsking(false); if (ok) startLive(); }} />
        <Theatre net={net} setNet={setNet} outbox={outbox} sms={sms} failNext={failNext} setFailNext={setFailNext}
          lite={lite} setLite={setLite} onIntro={() => void runIntro()}
          mode={mode} setMode={setMode} liveKind={liveState.kind} turns={turns} />
      </div>
    </Speak.Provider>
  );
}
