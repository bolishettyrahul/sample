// The family's doorway Didi stands in: lintel toranam (mango leaves and marigolds), the threshold step with kumkum dots,
// and a muggu on the floor. The muggu is the system-status floor: it draws itself, ripples while she listens, traces while she thinks.
import { memo, type CSSProperties } from 'react';

const v = (o: Record<string, number>) => o as CSSProperties;

export type Floor = 'idle' | 'draw' | 'listen' | 'think';

const P = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
};
const PETALS = Array.from({ length: 8 }, (_, i) => {
  const t = i * 45;
  return `M${P(118, t - 20)}C${P(162, t - 25)} ${P(194, t - 10)} ${P(196, t)}C${P(194, t + 10)} ${P(162, t + 25)} ${P(118, t + 20)}`;
});
const VEINS = Array.from({ length: 8 }, (_, i) => `M${P(130, i * 45)}L${P(172, i * 45)}`);
const DOTS = [
  ...Array.from({ length: 16 }, (_, i) => ({ p: P(206, i * 22.5 + 11.25), ring: 2 })),
  ...Array.from({ length: 8 }, (_, i) => ({ p: P(146, i * 45 + 22.5), ring: 1 })),
  ...Array.from({ length: 8 }, (_, i) => ({ p: P(182, i * 45), ring: 0 })),
];

export const Muggu = memo(function Muggu({ state }: { state: Floor }) {
  return (
    <svg className="muggu" data-state={state} viewBox="-216 -216 432 432" aria-hidden="true">
      <circle className="m-line" r="118" pathLength={1} style={v({ '--i': 0 })} />
      <circle className="m-line m-thin" r="106" pathLength={1} style={v({ '--i': 1 })} />
      {PETALS.map((d, i) => <path key={d} className="m-line" d={d} pathLength={1} style={v({ '--i': i + 2 })} />)}
      {VEINS.map((d, i) => <path key={d} className="m-line m-thin" d={d} pathLength={1} style={v({ '--i': i + 6 })} />)}
      <circle className="m-trace" r="112" pathLength={1} />
      {DOTS.map(({ p, ring }, i) => {
        const [x, y] = p.split(' ');
        return <circle key={i} className="m-dot" cx={x} cy={y} r={ring === 2 ? 5 : 4.5} style={v({ '--ring': ring, '--i': i % 8 })} />;
      })}
    </svg>
  );
});

// Toranam: a sagging string with leaves and marigolds alternating, generated once.
const SLOTS = 17, W = 600;
const sag = (t: number) => 8 + 12 * Math.sin(Math.PI * t);
const STRING = Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${(i / 40) * W} ${sag(i / 40).toFixed(1)}`).join('');
const HANG = Array.from({ length: SLOTS }, (_, i) => {
  const t = (i + 0.5) / SLOTS;
  return { x: t * W, y: sag(t), leaf: i % 2 === 0, tilt: ((i * 37) % 11) - 5 };
});

function Toranam() {
  return (
    <svg className="toranam" viewBox={`0 0 ${W} 86`} preserveAspectRatio="xMidYMin meet" aria-hidden="true">
      <path d={STRING} className="t-string" />
      {HANG.map((h, i) => h.leaf
        ? <g key={i} transform={`translate(${h.x} ${h.y}) rotate(${h.tilt})`}>
            <g className="t-leaf" style={v({ '--i': i })}>
              <path d="M0 0C12 13 12 40 0 60C-12 40 -12 13 0 0Z" />
              <path className="t-rib" d="M0 4L0 54" />
            </g>
          </g>
        : <g key={i} className="t-flower" transform={`translate(${h.x} ${h.y + 11})`}>
            <circle r="11" /><circle className="t-core" r="3.5" />
          </g>)}
    </svg>
  );
}

/** The wall and the door opening: drawn behind Didi; purely decorative, so hidden from assistive tech. */
export function ThresholdBack() {
  return (
    <div className="house" aria-hidden="true">
      <div className="door" />
    </div>
  );
}

/** Drawn in front of her: the lintel toranam, a fade into the sill that hides her below the waist, the step and the muggu she stands behind. */
export function ThresholdFront({ floor }: { floor: Floor }) {
  return (
    <div className="house-front">
      <Toranam />
      <div className="door-fade" />
      <div className="sill" />
      <div className="step" />
      <div className="floor"><Muggu state={floor} /></div>
    </div>
  );
}
