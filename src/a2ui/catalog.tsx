// A2UI spike (throwaway): the only components the generated panel may use. Mirrors server/catalog_didi.json.
// Each one renders with the app's own .card styles, so a generated panel looks like the rest of the Hearth.
import { z } from 'zod';
import { Catalog } from '@a2ui/web_core';
import { CommonSchemas } from '@a2ui/web_core/v1_0';
import { createComponentImplementation } from '@a2ui/react';

export const CATALOG_ID = 'https://suraksha.local/catalogs/didi/v1.json';

const Panel = createComponentImplementation(
  { name: 'Panel', schema: z.object({ title: z.string(), children: CommonSchemas.ChildList }) },
  ({ props, buildChild }) => (
    <section className="gen-panel" aria-label={props.title}>
      <h2 className="gen-title">{props.title}</h2>
      {(props.children ?? []).map(c => (typeof c === 'string' ? buildChild(c) : buildChild(c.id, c.basePath)))}
    </section>
  ),
);

const TONE = { info: '', reassure: ' card-ok', caution: ' card-worry' } as const;
const InfoCard = createComponentImplementation(
  { name: 'InfoCard', schema: z.object({ title: z.string(), body: z.string(), tone: z.enum(['info', 'reassure', 'caution']).optional() }) },
  ({ props }) => (
    <article className={`card gen-card${TONE[props.tone ?? 'info']}`}>
      <h3>{props.title}</h3>
      <p>{props.body}</p>
    </article>
  ),
);

const Checklist = createComponentImplementation(
  { name: 'Checklist', schema: z.object({ title: z.string(), items: z.array(z.string()).min(1).max(6) }) },
  ({ props }) => (
    <article className="card gen-card">
      <h3>{props.title}</h3>
      <ul className="gen-check">{props.items.map((t, i) => <li key={i}>{t}</li>)}</ul>
    </article>
  ),
);

const Steps = createComponentImplementation(
  { name: 'Steps', schema: z.object({ title: z.string(), steps: z.array(z.string()).min(1).max(6) }) },
  ({ props }) => (
    <article className="card gen-card">
      <h3>{props.title}</h3>
      <ol className="gen-steps">{props.steps.map((t, i) => <li key={i}>{t}</li>)}</ol>
    </article>
  ),
);

export const didiCatalog = new Catalog(CATALOG_ID, '1.0', [Panel, InfoCard, Checklist, Steps], []);

/** The fields a family actually reads. Only these go through the guard (ids and the catalog URL are not text). */
export const VISIBLE_FIELDS = ['title', 'body', 'items', 'steps'] as const;
