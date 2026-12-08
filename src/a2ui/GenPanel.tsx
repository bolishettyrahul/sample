// A2UI spike (throwaway): renders one generated surface, or a fixed card when anything about it is wrong.
// The layout comes from a model, so it is untrusted: every visible string goes through the same guard as Didi's speech.
import { useMemo } from 'react';
import { MessageProcessor } from '@a2ui/web_core';
import { A2uiSurface } from '@a2ui/react';
import { check } from '../live/guard';
import { didiCatalog, VISIBLE_FIELDS } from './catalog';

export type Gen = { kind: 'loading' } | { kind: 'failed'; why: string } | { kind: 'ready'; messages: unknown[] };

// MACHINE DRAFT Telugu: needs native review.
const FALLBACK = { title: 'దీదీ మాటల్లో చెబుతుంది', body: 'ఈ విషయం దీదీ మీకు నోటితో వివరిస్తుంది. వింటూ ఉండండి.' };

/** First guard trip in any visible field of any component, or null. */
export function tripIn(messages: unknown[]): string | null {
  for (const m of messages) {
    const comps = (m as { createSurface?: { components?: unknown[] } })?.createSurface?.components ?? [];
    for (const c of comps as Record<string, unknown>[]) {
      for (const f of VISIBLE_FIELDS) {
        const v = c[f];
        for (const s of Array.isArray(v) ? v : [v]) {
          const why = typeof s === 'string' ? check(s) : null;
          if (why) return `${String(c.id)}.${f}: ${why}`;
        }
      }
    }
  }
  return null;
}

function build(messages: unknown[]) {
  const trip = tripIn(messages);
  if (trip) return { error: `guard ${trip}` };
  try {
    const p = new MessageProcessor([didiCatalog]);
    p.processMessages(messages as Parameters<typeof p.processMessages>[0]);
    const surface = [...p.model.surfacesMap.values()][0];
    return surface ? { surface } : { error: 'no surface' };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'rejected' };
  }
}

export function GenPanel({ gen }: { gen: Gen }) {
  const built = useMemo(() => (gen.kind === 'ready' ? build(gen.messages) : null), [gen]);
  if (gen.kind === 'loading') return <div className="card gen-card gen-loading" role="status" aria-label="loading"><i /><i /><i /></div>;
  if (built?.surface) return <A2uiSurface surface={built.surface} />;
  const why = gen.kind === 'failed' ? gen.why : built?.error;
  console.warn('[a2ui] fallback card:', why);
  return (
    <article className="card gen-card" data-fallback>
      <h3>{FALLBACK.title}</h3>
      <p>{FALLBACK.body}</p>
    </article>
  );
}

/** Ask the server to draw the panel. Never throws: every failure becomes { kind: 'failed' }. */
export async function requestGen(what: string, facts: string[]): Promise<Gen> {
  try {
    const r = await fetch('/live/ui', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ what, facts }) });
    const body: unknown = await r.json().catch(() => null);
    const messages = (body as { messages?: unknown })?.messages;
    if (r.ok && Array.isArray(messages)) return { kind: 'ready', messages };
    return { kind: 'failed', why: `${r.status} ${String((body as { error?: unknown })?.error ?? '')}` };
  } catch {
    return { kind: 'failed', why: 'network' };
  }
}
