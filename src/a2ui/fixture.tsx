// A2UI spike fixtures (throwaway): the panel's four outcomes side by side, without Gemini. Open /a2ui.html.
// fixture-good.json is real output of the a2ui SDK compiler (server/ui_gen.py) for a sample model answer.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/noto-sans';
import '@fontsource-variable/noto-sans-telugu';
import '../index.css';
import '../cards.css';
import { GenPanel, type Gen } from './GenPanel';
import good from './fixture-good.json';

const withDigits = JSON.parse(JSON.stringify(good).replace('ఫోటోలు వెంటనే తీయండి.', 'రూ. 5000 వస్తుంది.')) as unknown[];
const unknownComponent = JSON.parse(JSON.stringify(good).replace('"Steps"', '"Slider"')) as unknown[];

const cases: [string, Gen][] = [
  ['valid surface', { kind: 'ready', messages: good }],
  ['guard trip (digits)', { kind: 'ready', messages: withDigits }],
  ['unknown component', { kind: 'ready', messages: unknownComponent }],
  ['loading', { kind: 'loading' }],
];

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 480px))', gap: 'var(--s6)', padding: 'var(--s6)' }}>
      {cases.map(([label, gen]) => (
        <section key={label} data-case={label}>
          <p style={{ color: 'var(--muted)', fontSize: 'var(--t-small)' }}>{label}</p>
          <GenPanel gen={gen} />
        </section>
      ))}
    </main>
  </StrictMode>,
);
