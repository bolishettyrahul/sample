// The right-hand column in each state. One reading path: what she says, then the one card that matters, then the way out.
import { NotebookPen, WifiOff } from 'lucide-react';
import { T, type FnId } from './content';
import { AnswerCard, CardSummary, type CardActions, type CardId, type Claim, type Net } from './cards';
import { Page } from './pages';
import { DeadlineBanner, Dock, Row, Said } from './ui';
import { longDate } from './seed';
import type { Clip } from './didi/voice';
import { GenPanel, type Gen } from './a2ui/GenPanel';

export type View = { kind: 'home' } | { kind: 'talk' } | { kind: 'page'; fn: FnId };
export interface Line { text: string; clip?: Clip }
interface Common { claim: Claim | null; net: Net; act: CardActions; onOpen: (id: FnId) => void }

export function HomeCol({ said, claim, onOpen }: Common & { said: Line }) {
  return (
    <div className="col-home">
      <Said text={said.text} clip={said.clip} as="h1" />
      {claim && <DeadlineBanner at={claim.deadlineAt} />}
      <div className="rows">{(['policies', 'covered', 'dates', 'sos'] as FnId[]).map(id => <Row key={id} id={id} onOpen={onOpen} />)}</div>
    </div>
  );
}

export function TalkCol({ said, heard, listening, feed, active, onPick, gen, claim, net, act, onOpen }: Common & {
  said: Line | null; heard: string | null; listening: boolean; feed: CardId[]; active: CardId | null; onPick: (c: CardId) => void;
  gen: Gen | null;
}) {
  const current = active ?? feed.at(-1) ?? null;
  return (<>
    {claim && <DeadlineBanner at={claim.deadlineAt} />}
    <div className="talk">
      {listening && <p className="heard heard-live" role="status" aria-label={T.listening}><i /><i /><i /></p>}
      {heard && <p className="heard">{heard}</p>}
      {said && <Said text={said.text} clip={said.clip} />}
      {gen && <GenPanel gen={gen} />}
      {current && <AnswerCard key={current} id={current} active claim={claim} net={net} act={act} />}
      {feed.length > 1 && <div className="earlier">{feed.filter(c => c !== current).map(c => <CardSummary key={c} id={c} onPick={onPick} />)}</div>}
    </div>
    <Dock onOpen={onOpen} />
  </>);
}

export function PageCol({ fn, claim, onOpen, onEvent, onSay }: Common & {
  fn: FnId; onEvent: (e: keyof typeof T.events) => void; onSay: (clip: Clip, mood?: 'concerned') => void;
}) {
  return (<>
    <div className="talk"><Page id={fn} deadlineAt={claim?.deadlineAt ?? null} onEvent={onEvent} onSay={onSay} /></div>
    <Dock current={fn} onOpen={onOpen} />
  </>);
}

/** Normal mode (no data): what is saved on the phone, honestly labelled; every button still works. */
export function NormalCol({ claim, net, act, onOpen, view, onEvent, onSay }: Common & {
  view: View; onEvent: (e: keyof typeof T.events) => void; onSay: (clip: Clip, mood?: 'concerned') => void;
}) {
  const band = (
    <div className="offline-band" role="status">
      <WifiOff aria-hidden="true" />
      <p><b>{T.offlineBand}</b><span>{net === 'sms' ? T.smsHint : T.offlineSub}</span></p>
    </div>
  );
  if (view.kind === 'page') return (<>{band}<PageCol fn={view.fn} claim={claim} net={net} act={act} onOpen={onOpen} onEvent={onEvent} onSay={onSay} /></>);
  return (<>
    {band}
    {claim && <DeadlineBanner at={claim.deadlineAt} />}
    <div className="talk">
      {claim && <AnswerCard id="inform" active claim={claim} net={net} act={act} />}
      {claim && (claim.photos === 'none'
        ? <AnswerCard id="checklist" claim={claim} net={net} act={act} />
        : <AnswerCard id="photos" claim={claim} net={net} act={act} />)}
      <article className="card notes">
        <header><NotebookPen aria-hidden="true" /><span>{T.notesTitle}</span></header>
        {claim
          ? <ul className="note-list">
              <li>{T.deadlineLabel}: <b className="num">{T.hours72}</b> · {longDate(new Date(claim.deadlineAt))}</li>
              <li>{T.checklistLabel}: {T.checkPhotos}, {T.checkReceipt}, {T.checkPassbook}</li>
            </ul>
          : <p className="empty">{T.notesEmpty}</p>}
      </article>
    </div>
    <Dock onOpen={onOpen} />
  </>);
}
