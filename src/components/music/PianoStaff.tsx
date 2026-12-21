import { memo } from "react";
import { bars, measure, nameOf, position } from "../../lib/music/satie";
import { glyph } from "./notation";

function Staff({
  bass,
  guide,
  signature,
  end = 337,
  meter = false,
}: {
  bass: boolean;
  guide: boolean;
  signature: boolean;
  end?: number;
  meter?: boolean;
}) {
  const landmark = bass ? 12 : 36;
  const start = guide ? 30 : 4;
  return (
    <>
      {[0, 12, 24, 36, 48].map((y) => (
        <path
          key={y}
          d={`M${start} ${y}H${end}`}
          stroke={
            guide && y === landmark ? "var(--site-accent)" : "currentColor"
          }
          strokeWidth={guide && y === landmark ? 1.8 : 1.2}
          opacity={guide && y === landmark ? 1 : 0.68}
        />
      ))}
      <path
        d={bass ? glyph.bass : glyph.treble}
        transform={`translate(${start + 5} ${landmark})`}
      />
      {signature && (
        <g transform={`translate(${start + 46} ${bass ? 12 : 0})`}>
          <path d={glyph.sharp} />
          <path d={glyph.sharp} transform="translate(16 18)" />
        </g>
      )}
      {meter && (
        <g transform={`translate(${start + 86} 12)`}>
          <path d={glyph.three} />
          <path d={glyph.four} transform="translate(-1 24)" />
        </g>
      )}
      {guide && (
        <g fill="var(--site-accent)" fontSize="13" fontWeight="600">
          <text x="25" y={landmark + 4} textAnchor="end">
            {bass ? "F3" : "G4"}
          </text>
          <g transform={`translate(81 ${bass ? -12 : 60})`}>
            <path d="M-12 0H12" stroke="var(--site-accent)" strokeWidth="1.4" />
            <ellipse rx="6" ry="4" transform="rotate(-18)" opacity=".65" />
            <text x="16" y="4">
              C4
            </text>
          </g>
        </g>
      )}
    </>
  );
}
function Stack({
  notes,
  x,
  bass,
  signature,
  duration = 1,
  stem,
}: {
  notes: number[];
  x: number;
  bass: boolean;
  signature: boolean;
  duration?: number;
  stem?: "up" | "down";
}) {
  const ys = notes.map(
    (n) => 48 - (position(n) - position(bass ? 43 : 64)) * 6,
  );
  if (!ys.length) return null;

  const up = stem ? stem === "up" : ys[0] + ys[ys.length - 1] > 48;
  const top = Math.min(...ys),
    bottom = Math.max(...ys);
  const ledger: number[] = [];
  for (let y = -12; y >= top; y -= 12) ledger.push(y);
  for (let y = 60; y <= bottom; y += 12) ledger.push(y);
  return (
    <g transform={`translate(${x} 0)`}>
      {ledger.map((y) => (
        <path
          key={y}
          d={`M-11 ${y}h22`}
          stroke="currentColor"
          strokeWidth="1.5"
        />
      ))}
      <path
        d={
          up
            ? `M6.45 ${bottom - 2}V${top - 34}`
            : `M-6.45 ${top + 2}V${Math.min(bottom + 34, 88)}`
        }
        stroke="currentColor"
        strokeWidth="1.35"
      />
      {ys.map((y, i) => (
        <g
          key={notes[i]}
          transform={`translate(${y === ys[i - 1] - 6 ? 13 : 0} ${y})`}
        >
          {signature && [0, 5].includes(notes[i] % 12) && (
            <path d={glyph.natural} transform="translate(-20 0)" />
          )}
          <path
            d={duration === 1 ? glyph.black : glyph.half}
            transform="translate(-7 0)"
          />
          {duration === 3 && <circle cx="13" cy={y % 12 ? 0 : -5} r="2" />}
        </g>
      ))}
    </g>
  );
}
export function CardStaff({
  bass,
  notes,
  signature,
}: {
  bass: boolean;
  notes: number[];
  signature: boolean;
}) {
  return (
    <svg
      viewBox="0 -66 340 202"
      aria-label={bass ? "Bass clef" : "Treble clef"}
      role="img"
    >
      <Staff bass={bass} guide={false} signature={signature} />
      <Stack notes={notes} x={184} bass={bass} signature={signature} />
    </svg>
  );
}
const step = 60;
const barWidth = step * 3;

function MeasureNotes({
  bar,
  bass,
  names,
  selected,
}: {
  bar: number;
  bass: boolean;
  names: boolean;
  selected: number;
}) {
  const { beats } = measure(bar);
  return (
    <>
      {beats.map((b, i) => {
        const ns = bass ? b.left : b.right;
        if (!ns.length) return null;
        const x = (i + 0.5) * step;
        const duration = bass
          ? i === 0
            ? 3
            : i === 1 && !beats[2].left.length
              ? 2
              : 1
          : b.duration;
        const stem =
          bass && beats[1].left.length && !beats[2].left.length
            ? i === 0 && ns[0] >= 38
              ? "down"
              : i === 1 && ns[ns.length - 1] <= 67
                ? "up"
                : undefined
            : undefined;
        return (
          <g
            key={x}
            color={i === selected ? "var(--site-accent)" : "inherit"}
            fill="currentColor"
          >
            <Stack
              notes={ns}
              x={x}
              bass={bass}
              signature
              duration={duration}
              stem={stem}
            />
            {names && (
              <text
                x={x}
                y={bass ? 101 : -38}
                textAnchor="middle"
                fontWeight={i === selected ? 650 : 450}
                fontSize={16}
              >
                {ns.map((n, k) => (
                  <tspan key={n} x={x} dy={k ? (bass ? 18 : -18) : 0}>
                    {nameOf(n)}
                  </tspan>
                ))}
              </text>
            )}
          </g>
        );
      })}
      {!bass &&
        !beats[0].right.length &&
        (beats[1].right.length ? (
          <path d={glyph.rest} transform="translate(23 24)" />
        ) : (
          <path d={glyph.whole} transform="translate(83 12)" />
        ))}
      {bass &&
        beats[1].left.length > 0 &&
        !beats[2].left.length &&
        beats[0].left[0] >= 38 && (
          <path d={glyph.rest} transform="translate(23 5)" />
        )}
    </>
  );
}

export const GrandStaff = memo(function GrandStaff({
  first,
  count,
  selected,
  guide,
  names,
  chords,
  onBeat,
}: {
  first: number;
  count: number;
  selected: number;
  guide: boolean;
  names: boolean;
  chords: boolean;
  onBeat: (tick: number) => void;
}) {
  const start = (guide ? 30 : 4) + (first === 0 ? 116 : 86);
  const end = start + barWidth * count;
  const width = end + 3;
  const indices = Array.from(
    { length: Math.min(count, bars.length - first) },
    (_, i) => first + i,
  );
  const right = start + barWidth * indices.length;
  const beats = indices.flatMap((bar) => measure(bar).beats);
  // Extra room for stacked pitch labels beyond the usual melody and triad.
  const above = names
    ? 18 * Math.max(0, ...beats.map((b) => b.right.length - 1))
    : 0;
  const below = names
    ? 18 * Math.max(0, ...beats.map((b) => b.left.length - 3))
    : 0;
  const height = (names ? 382 : 328) + above + below;
  return (
    <div className="pr-system">
      <svg
        className="pr-score"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Measures ${first + 1} to ${first + indices.length}, D major, three four`}
      >
        <g transform={`translate(0 ${above})`}>
          <path d={`M${guide ? 30 : 4} 84V276`} stroke="currentColor" />
          {[false, true].map((bass) => (
            <g key={String(bass)} transform={`translate(0 ${bass ? 228 : 84})`}>
              <Staff
                bass={bass}
                guide={guide}
                signature
                meter={first === 0}
                end={right}
              />
              {indices.map((bar, i) => (
                <g key={bar} transform={`translate(${start + i * barWidth} 0)`}>
                  <MeasureNotes
                    bar={bar}
                    bass={bass}
                    names={names}
                    selected={selected - i * 3}
                  />
                </g>
              ))}
            </g>
          ))}
        </g>
        {indices.map((bar, i) => (
          <g key={bar} transform={`translate(${start + i * barWidth} 0)`}>
            <path
              d={`M${barWidth} ${84 + above}V${276 + above}`}
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <text x="6" y="23" fontSize="16" fill="var(--site-muted)">
              {bar + 1}
            </text>
            {chords && (
              <text
                x="90"
                y="24"
                textAnchor="middle"
                fontSize="23"
                fontWeight="600"
                fill="var(--site-accent)"
              >
                {bars[bar][0]}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div
        className="pr-beats"
        style={{
          top: `${3000 / height}%`,
          left: `${(100 * start) / width}%`,
          width: `${(100 * (right - start)) / width}%`,
        }}
      >
        {indices.flatMap((bar, j) =>
          [0, 1, 2].map((i) => (
            <button
              type="button"
              key={bar * 3 + i}
              aria-label={`Bar ${bar + 1}, beat ${i + 1}`}
              aria-pressed={selected === j * 3 + i}
              onClick={() => onBeat(bar * 3 + i)}
            />
          )),
        )}
      </div>
    </div>
  );
});
