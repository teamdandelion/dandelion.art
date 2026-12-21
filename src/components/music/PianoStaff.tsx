import { measure, nameOf, position } from "../../lib/music/satie";
import { glyph } from "./notation";

function Staff({
  bass,
  guide,
  signature,
  grand = false,
}: {
  bass: boolean;
  guide: boolean;
  signature: boolean;
  grand?: boolean;
}) {
  const landmark = bass ? 12 : 36;
  const start = grand ? 30 : 4;
  return (
    <>
      {[0, 12, 24, 36, 48].map((y) => (
        <path
          key={y}
          d={`M${start} ${y}H337`}
          stroke={
            guide && y === landmark ? "var(--site-accent)" : "currentColor"
          }
          strokeWidth={guide && y === landmark ? 1.6 : 1}
          opacity={guide && y === landmark ? 1 : 0.58}
        />
      ))}
      <path
        d={bass ? glyph.bass : glyph.treble}
        transform={`translate(${start + 5} ${landmark})`}
      />
      {signature && (
        <g transform={`translate(${start + 41} ${bass ? 12 : 0})`}>
          <path d={glyph.sharp} />
          <path d={glyph.sharp} transform="translate(13 18)" />
        </g>
      )}
      {grand && (
        <g transform="translate(103 12)">
          <path d={glyph.three} />
          <path d={glyph.four} transform="translate(-1 24)" />
        </g>
      )}
      {guide && (
        <g fill="var(--site-accent)" fontSize="13" fontWeight="600">
          <text x="25" y={landmark + 4} textAnchor="end">
            {bass ? "F3" : "G4"}
          </text>
          <g transform={`translate(84 ${bass ? -12 : 60})`}>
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
export function GrandStaff({
  bar,
  beat,
  guide,
  names,
}: {
  bar: number;
  beat: number;
  guide: boolean;
  names: boolean;
}) {
  const { beats } = measure(bar);
  return (
    <svg
      className="pr-score"
      viewBox="0 0 340 296"
      role="img"
      aria-label={`Measure ${bar + 1}, D major, three four`}
    >
      <rect
        x={124 + beat * 72}
        y="4"
        width="68"
        height="288"
        rx="9"
        fill="var(--site-accent)"
        opacity=".09"
      />
      <path d="M30 54V228M337 54V228" stroke="currentColor" opacity=".68" />
      <path
        d="M22 54 C4 72 33 127 10 141 C33 155 4 210 22 228 C-2 211 29 159 7 141 C29 123 -2 71 22 54"
        transform="translate(6 0) scale(.85 1)"
        opacity={guide ? 0 : 1}
      />
      {[false, true].map((bass) => (
        <g key={String(bass)} transform={`translate(0 ${bass ? 180 : 54})`}>
          <Staff bass={bass} guide={guide} signature grand />
          {beats.map((b, i) => {
            const ns = bass ? b.left : b.right;
            if (!ns.length) return null;
            const x = 158 + i * 72;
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
                color={i === beat ? "var(--site-accent)" : "inherit"}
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
                    y={bass ? 106 : -36}
                    textAnchor="middle"
                    fontWeight={i === beat ? 650 : 450}
                    fontSize={ns.length > 3 ? 11 : 13}
                  >
                    {ns.map(nameOf).join(" ")}
                  </text>
                )}
              </g>
            );
          })}
          {!bass &&
            !beats[0].right.length &&
            (beats[1].right.length ? (
              <path d={glyph.rest} transform="translate(152 24)" />
            ) : (
              <path d={glyph.whole} transform="translate(223 12)" />
            ))}
          {bass &&
            beats[1].left.length > 0 &&
            !beats[2].left.length &&
            beats[0].left[0] >= 38 && (
              <path d={glyph.rest} transform="translate(152 5)" />
            )}
        </g>
      ))}
    </svg>
  );
}
