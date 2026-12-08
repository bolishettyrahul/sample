// The four function pages. Didi stays in the doorway; the right column swaps to the page she points at.
import { useState } from 'react';
import { AlarmClock, BadgeCheck, ChevronRight, CircleCheck, CircleX, Clock, Flower, Hospital, PawPrint, TriangleAlert, Wheat, type LucideIcon } from 'lucide-react';
import { fn, T, V, type FnId } from './content';
import { DATES, POLICIES, dayNum, daysUntil, monthShort, policy, rupees, type Policy, type PolicyId, type Status } from './seed';
import { Said, SpeakButton, useCountdown } from './ui';
import type { Clip } from './didi/voice';

const STATUS: Record<Status, { text: string; icon: LucideIcon; cls: string }> = {
  active: { text: T.active, icon: BadgeCheck, cls: 'chip-ok' },
  lapsed: { text: T.lapsed, icon: TriangleAlert, cls: 'chip-worry' },
  renewSoon: { text: T.renewSoon, icon: Clock, cls: 'chip-soon' },
};
function StatusChip({ s }: { s: Status }) {
  const { text, icon: Icon, cls } = STATUS[s];
  return <span className={`chip ${cls}`}><Icon aria-hidden="true" />{text}</span>;
}

function PageHead({ id }: { id: FnId }) {
  const f = fn(id), Icon = f.icon;
  return (
    <header className="page-head">
      <span className={`row-ico tint-${id}`}><Icon aria-hidden="true" /></span>
      <h1 id="page-title">{f.te}<small lang="en">{f.en}</small></h1>
    </header>
  );
}

/* ---------- My policies: needs-attention first, then the rest; tap for the full card ---------- */
function PolicyDetail({ p, onBack }: { p: Policy; onBack: () => void }) {
  const Icon = p.icon;
  return (
    <article className="card policy-card" data-status={p.status}>
      <header><Icon aria-hidden="true" /><span>{p.short} · {p.member}</span><StatusChip s={p.status} /></header>
      <b className="title">{p.scheme}</b>
      <p className="muted">{p.detail}</p>
      {p.note && <p className={`notice notice-${p.status}`}><TriangleAlert aria-hidden="true" />{p.note}{p.noteClip && <SpeakButton clip={p.noteClip} label={p.note} />}</p>}
      <div className="card-row">
        <span className="money"><small>{T.sumInsured}</small><b className="num big">{rupees(p.sum)}</b></span>
        <SpeakButton clip={p.sumClip} card label={T.sumInsured} />
      </div>
      <p className="doc"><BadgeCheck aria-hidden="true" />{p.doc} · {T.docOnPhone}</p>
      <p className="src">{p.src}</p>
      <p className="confirm">{T.confirm}</p>
      <button type="button" className="secondary" onClick={onBack}>{T.allPolicies}</button>
    </article>
  );
}

function Policies({ onSay }: { onSay: (clip: Clip, mood?: 'concerned') => void }) {
  const [open, setOpen] = useState<PolicyId | null>(null);
  if (open) return <PolicyDetail p={policy(open)} onBack={() => setOpen(null)} />;
  return (
    <ul className="list">
      {POLICIES.map(p => {
        const Icon = p.icon;
        return (
          <li key={p.id}>
            <button type="button" className="list-hit" data-status={p.status}
              onClick={() => { setOpen(p.id); if (p.noteClip) onSay(p.noteClip, p.status === 'lapsed' ? 'concerned' : undefined); }}>
              <span className="list-ico"><Icon aria-hidden="true" /></span>
              <span className="list-text"><b>{p.short}</b><small>{p.scheme} · {p.member}</small></span>
              <StatusChip s={p.status} />
              <ChevronRight aria-hidden="true" className="chev" />
            </button>
          </li>);
      })}
    </ul>
  );
}

/* ---------- What's covered: pick one policy, see covered / not covered in plain words ---------- */
function Covered() {
  const [id, setId] = useState<PolicyId>('crop');
  const p = policy(id);
  return (<>
    <div className="choose" role="radiogroup" aria-label={fn('covered').te}>
      {POLICIES.map(x => (
        <button key={x.id} type="button" role="radio" aria-checked={x.id === id} className="choice" onClick={() => setId(x.id)}>
          <x.icon aria-hidden="true" />{x.short}
        </button>))}
    </div>
    <article className="card" key={id}>
      <header><p.icon aria-hidden="true" /><span>{p.scheme}</span></header>
      <h2 className="sub"><CircleCheck aria-hidden="true" className="ok" />{T.covered}</h2>
      <ul className="cover">{p.covered.map(c => <li key={c}><CircleCheck aria-hidden="true" className="ok" />{c}</li>)}</ul>
      <h2 className="sub"><CircleX aria-hidden="true" className="no" />{T.notCovered}</h2>
      <ul className="cover">{p.notCovered.map(c => <li key={c}><CircleX aria-hidden="true" className="no" />{c}</li>)}</ul>
      <div className="card-row">
        <span className="money"><small>{T.sumInsured}</small><b className="num">{rupees(p.sum)}</b></span>
        <SpeakButton clip={p.sumClip} card label={T.sumInsured} />
      </div>
      <p className="src">{p.src}</p>
      <p className="confirm">{T.confirm}</p>
    </article>
  </>);
}

/* ---------- Dates: nearest first; a running claim clock always leads ---------- */
function Dates({ deadlineAt }: { deadlineAt: number | null }) {
  const left = useCountdown(deadlineAt);
  const items = DATES.filter(d => daysUntil(d.at) > 0);
  if (!deadlineAt && !items.length) return <p className="empty">{T.datesEmpty}</p>;
  return (
    <ol className="timeline">
      {deadlineAt && (
        <li className="when when-now">
          <span className="when-day"><AlarmClock aria-hidden="true" /></span>
          <span className="when-text"><b>{T.deadlineLabel}</b><small>{policy('crop').short}</small></span>
          <b className="num when-left">{left}</b>
          <SpeakButton clip="num_72h" card label={T.deadlineLabel} />
        </li>)}
      {items.map(d => (
        <li key={d.id} className="when">
          <span className="when-day"><b className="num">{dayNum(d.at)}</b><small>{monthShort(d.at)}</small></span>
          <span className="when-text"><b>{d.title}</b><small>{policy(d.policy).short} · {policy(d.policy).member}</small></span>
          <span className="chip chip-soon when-left">{T.daysLeft(daysUntil(d.at))}</span>
          <SpeakButton clip={d.clip} label={d.title} />
        </li>))}
    </ol>
  );
}

/* ---------- Something happened: four events; crop loss runs the full story ---------- */
const EVENTS: { id: keyof typeof T.events; icon: LucideIcon }[] = [
  { id: 'crop', icon: Wheat }, { id: 'hospital', icon: Hospital }, { id: 'death', icon: Flower }, { id: 'animal', icon: PawPrint },
];
function Happened({ onEvent }: { onEvent: (e: keyof typeof T.events) => void }) {
  return (
    <div className="events">
      {EVENTS.map(e => (
        <button key={e.id} type="button" className="event" onClick={() => onEvent(e.id)}>
          <span className="row-ico"><e.icon aria-hidden="true" /></span><b>{T.events[e.id]}</b>
        </button>))}
    </div>
  );
}

export function Page({ id, deadlineAt, onEvent, onSay }: {
  id: FnId; deadlineAt: number | null; onEvent: (e: keyof typeof T.events) => void; onSay: (clip: Clip, mood?: 'concerned') => void;
}) {
  const f = fn(id);
  return (
    <section className="page" key={id} aria-labelledby="page-title">
      <PageHead id={id} />
      <Said text={V[f.page]} clip={f.page} />
      {id === 'policies' && <Policies onSay={onSay} />}
      {id === 'covered' && <Covered />}
      {id === 'dates' && <Dates deadlineAt={deadlineAt} />}
      {id === 'sos' && <Happened onEvent={onEvent} />}
    </section>
  );
}
