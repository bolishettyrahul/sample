// What sits in Didi's slot until her 3D figure is ready: a calm loading line, or an error with retry (her voice still works).
import { T } from '../content';

export type DidiLoad = 'loading' | 'error' | 'ready';

export function DidiStatus({ state, onRetry }: { state: Exclude<DidiLoad, 'ready'>; onRetry: () => void }) {
  return (
    <div className="didi-status" role="status">
      {state === 'loading'
        ? <p>{T.didiLoading}</p>
        : <>
            <p>{T.didiError}</p>
            <button type="button" className="secondary" onClick={onRetry}>{T.didiRetry}</button>
          </>}
    </div>
  );
}
