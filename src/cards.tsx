// Answer cards: every number comes from data (seed.ts / the claim clock), every card names its source and says "confirm".
import { AlarmClock, BadgeCheck, Camera, Check, CloudUpload, FileCheck2, Images, ListChecks, MessageSquareText, RotateCw, Send, Sprout, TriangleAlert } from 'lucide-react';
import { T } from './content';
import { policy, rupees, longDate } from './seed';
import { SpeakButton, useCountdown } from './ui';
import { Muggu } from './threshold';

export type Net = 'online' | 'hub' | 'sms' | 'offline';
export type CardId = 'loading' | 'deadline' | 'policy' | 'checklist' | 'photos' | 'inform' | 'packet' | 'notInDemo';
export interface Claim {
  deadlineAt: number;
  photos: 'none' | 'saved' | 'uploading' | 'sent';
  inform: 'none' | 'queued' | 'sending' | 'acked' | 'failed';
}
export interface CardActions { takePhoto(): void; inform(): void }

export const SUMMARY: Record<CardId, { icon: typeof AlarmClock; text: string }> = {
  loading: { icon: RotateCw, text: T.thinking },
  deadline: { icon: AlarmClock, text: `${T.deadlineLabel} · ${T.hours72}` },
  policy: { icon: Sprout, text: policy('crop').short },
  checklist: { icon: ListChecks, text: T.checklistLabel },
  photos: { icon: Images, text: T.photosLabel },
  inform: { icon: Send, text: T.informLabel },
  packet: { icon: FileCheck2, text: T.packetLabel },
  notInDemo: { icon: TriangleAlert, text: T.notInDemoLabel },
};

export function CardSummary({ id, onPick }: { id: CardId; onPick: (c: CardId) => void }) {
  const { icon: Icon, text } = SUMMARY[id];
  return <button type="button" className="summary" onClick={() => onPick(id)}><Icon aria-hidden="true" /><span>{text}</span></button>;
}

const Confirm = () => <p className="confirm">{T.confirm}</p>;

function Deadline({ claim }: { claim: Claim }) {
  const left = useCountdown(claim.deadlineAt);
  return (<>
    <header><AlarmClock aria-hidden="true" /><span>{T.deadlineLabel}</span></header>
    <div className="card-row"><b className="big num">{T.hours72}</b><SpeakButton clip="num_72h" card label={T.hours72} /></div>
    <dl className="facts">
      <div><dt>{T.remaining}</dt><dd className="num">{left}</dd></div>
      <div><dt>{T.until}</dt><dd>{longDate(new Date(claim.deadlineAt))}</dd></div>
    </dl>
    <p className="src">{T.srcRule}</p>
  </>);
}

function CropPolicy() {
  const p = policy('crop');
  return (<>
    <header><Sprout aria-hidden="true" /><span>{p.short} · {p.member}</span></header>
    <b className="title">{p.scheme}</b>
    <p className="muted">{p.detail}</p>
    <div className="card-row">
      <span className="chip chip-ok"><BadgeCheck aria-hidden="true" />{T.active}</span>
      <span className="money"><small>{T.sumInsured}</small><b className="num">{rupees(p.sum)}</b></span>
      <SpeakButton clip={p.sumClip} card label={T.sumInsured} />
    </div>
    <p className="src">{p.src}</p>
    <Confirm />
  </>);
}

function Checklist({ claim, act }: { claim: Claim; act: CardActions }) {
  const photosDone = claim.photos !== 'none';
  const items = [{ t: T.checkPhotos, done: photosDone }, { t: T.checkReceipt, done: true }, { t: T.checkPassbook, done: true }];
  return (<>
    <header><ListChecks aria-hidden="true" /><span>{T.checklistLabel}</span></header>
    <ul className="checks">
      {items.map(i => (
        <li key={i.t} data-done={i.done || undefined}>
          <span className="box" aria-hidden="true">{i.done && <Check />}</span><span>{i.t}</span>
          {i.done && <small>{T.docOnPhone}</small>}
        </li>))}
    </ul>
    {!photosDone && <button type="button" className="primary" onClick={act.takePhoto}><Camera aria-hidden="true" />{T.takePhoto}</button>}
    <Confirm />
  </>);
}

function Photos({ claim }: { claim: Claim }) {
  const status = { none: '', saved: T.photosSaved, uploading: T.photosUploading, sent: T.photosSent }[claim.photos];
  return (<>
    <header><Images aria-hidden="true" /><span>{T.photosLabel}</span></header>
    <div className="shots">{[1, 2, 3].map(n => <figure key={n} className="shot"><Sprout aria-hidden="true" /><figcaption>{T.sampleShot} {n}</figcaption></figure>)}</div>
    <p className="status" data-state={claim.photos}>
      {claim.photos === 'uploading' ? <CloudUpload aria-hidden="true" /> : claim.photos === 'sent' ? <BadgeCheck aria-hidden="true" /> : <Check aria-hidden="true" />}
      {status}
    </p>
    {claim.photos === 'uploading' && <div className="bar" role="progressbar" aria-label={T.photosUploading}><i /></div>}
  </>);
}

function Inform({ claim, net, act }: { claim: Claim; net: Net; act: CardActions }) {
  const s = claim.inform;
  const label = net === 'sms' ? T.informSms : T.informOnline;
  return (<>
    <header><MessageSquareText aria-hidden="true" /><span>{T.informLabel}</span></header>
    <p>{policy('crop').scheme} · {T.events.crop}</p>
    {s === 'none' && (net === 'offline'
      ? <button type="button" className="primary" onClick={act.inform}><Send aria-hidden="true" />{T.informSms}</button>
      : <button type="button" className="primary" onClick={act.inform}><Send aria-hidden="true" />{label}</button>)}
    {s === 'queued' && <p className="status" data-state="queued"><AlarmClock aria-hidden="true" />{T.informQueued}</p>}
    {s === 'sending' && <p className="status" data-state="sending"><RotateCw aria-hidden="true" className="spin" />{T.informSending}</p>}
    {s === 'acked' && <p className="status" data-state="sent"><BadgeCheck aria-hidden="true" />{T.informAcked}</p>}
    {s === 'failed' && <>
      <p className="status" data-state="failed"><TriangleAlert aria-hidden="true" />{T.informFailed}</p>
      <button type="button" className="secondary" onClick={act.inform}><RotateCw aria-hidden="true" />{T.retry}</button>
    </>}
    <Confirm />
  </>);
}

function Packet() {
  return (<>
    <header><FileCheck2 aria-hidden="true" /><span>{T.packetLabel}</span></header>
    <ul className="checks">{T.packetItems.map(t => <li key={t} data-done><span className="box" aria-hidden="true"><Check /></span><span>{t}</span></li>)}</ul>
    <button type="button" className="primary"><FileCheck2 aria-hidden="true" />{T.packetShow}</button>
    <Confirm />
  </>);
}

export function AnswerCard({ id, active, claim, net, act }: { id: CardId; active?: boolean; claim: Claim | null; net: Net; act: CardActions }) {
  const tone = id === 'deadline' ? ' card-worry' : id === 'packet' ? ' card-ok' : '';
  return (
    <article className={`card card-${id}${tone}`} data-active={active || undefined} aria-busy={id === 'loading' || undefined}>
      {id === 'loading' && <div className="loading"><Muggu state="think" /><span>{T.thinking}</span></div>}
      {id === 'deadline' && claim && <Deadline claim={claim} />}
      {id === 'policy' && <CropPolicy />}
      {id === 'checklist' && claim && <Checklist claim={claim} act={act} />}
      {id === 'photos' && claim && <Photos claim={claim} />}
      {id === 'inform' && claim && <Inform claim={claim} net={net} act={act} />}
      {id === 'packet' && <Packet />}
      {id === 'notInDemo' && <><header><TriangleAlert aria-hidden="true" /><span>{T.notInDemoLabel}</span></header><p>{T.events.crop}</p></>}
    </article>
  );
}
