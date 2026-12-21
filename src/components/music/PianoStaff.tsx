import { measure, nameOf, position } from "../../lib/music/satie";

function Clef({ bass }: { bass: boolean }) {
  return bass ? (
    <g transform="translate(8 0)" fill="currentColor">
      <path d="M3 45 Q37 28 31 9 C27 -6 4 -4 2 12 C5 2 21 -4 24 10 Q28 27 3 45" />
      <circle cx="7" cy="12" r="5" />
      <circle cx="37" cy="6" r="2" />
      <circle cx="37" cy="18" r="2" />
    </g>
  ) : (
    <g transform="translate(9 0)" fill="currentColor">
      <path
        d="M19 39 C-1 31 34 10 25 -19 C2 1 42 26 27 60 Q23 67 15 62"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
      <path d="M25 -19 C16 0 2 13 2 29 C2 55 37 51 34 32 C31 15 5 23 16 37 Q10 26 23 27 C37 28 32 52 15 44 C-7 31 33 14 25 -19" />
      <circle cx="15" cy="60" r="4" />
    </g>
  );
}
function Staff({
  bass,
  guide,
  signature,
}: {
  bass: boolean;
  guide: boolean;
  signature: boolean;
}) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((k) => (
        <path
          key={k}
          d={`M4 ${k * 12}h332`}
          stroke={
            guide && k === (bass ? 1 : 3)
              ? "var(--site-accent)"
              : "currentColor"
          }
          strokeWidth={guide && k === (bass ? 1 : 3) ? 2.5 : 0.8}
        />
      ))}
      <Clef bass={bass} />
      {signature && (
        <g fontSize="24">
          <text x="51" y={bass ? 20 : 8}>
            ♯
          </text>
          <text x="64" y={bass ? 38 : 26}>
            ♯
          </text>
        </g>
      )}
      {guide && (
        <text
          x="25"
          y={bass ? -10 : 85}
          fontSize="13"
          fill="var(--site-accent)"
          textAnchor="middle"
        >
          {bass ? "F3" : "G4"}
        </text>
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
}: {
  notes: number[];
  x: number;
  bass: boolean;
  signature: boolean;
  duration?: number;
}) {
  const ys = notes.map(
    (n) => 48 - (position(n) - position(bass ? 43 : 64)) * 6,
  );
  if (!ys.length) return null;
  const up = ys[0] + ys[ys.length - 1] > 48;
  const ledger: number[] = [];
  for (let y = -12; y >= Math.min(...ys); y -= 12) ledger.push(y);
  for (let y = 60; y <= Math.max(...ys); y += 12) ledger.push(y);
  return (
    <g transform={`translate(${x} 0)`}>
      {ledger.map((y) => (
        <path key={y} d={`M-12 ${y}h24`} stroke="currentColor" />
      ))}
      <path
        d={
          up
            ? `M7 ${ys[0]}V${Math.min(...ys) - 31}`
            : `M-7 ${Math.min(...ys)}V${ys[0] + 31}`
        }
        stroke="currentColor"
        strokeWidth="1.5"
      />
      {ys.map((y, i) => (
        <g
          key={notes[i]}
          transform={`translate(${y === ys[i - 1] - 6 ? 13 : 0} ${y})`}
        >
          {signature && [0, 5].includes(notes[i] % 12) && (
            <text x="-21" y="7" fontSize="21">
              ♮
            </text>
          )}
          <ellipse
            rx="7"
            ry="4.4"
            transform="rotate(-19)"
            stroke="currentColor"
            strokeWidth="2"
            fill={duration === 1 ? "currentColor" : "var(--site-surface)"}
          />
          {duration === 3 && <circle cx="14" cy={y % 12 ? 0 : -5} r="2" />}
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
      viewBox="0 -62 340 190"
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
      viewBox="0 0 340 372"
      role="img"
      aria-label={`Measure ${bar + 1}, D major, three four`}
    >
      <rect
        x={83 + beat * 84}
        y="3"
        width="81"
        height="366"
        rx="10"
        fill="var(--site-soft)"
      />
      <path d="M4 60V268M336 60V268" stroke="currentColor" />
      {[false, true].map((bass) => (
        <g key={String(bass)} transform={`translate(0 ${bass ? 220 : 60})`}>
          <Staff bass={bass} guide={guide} signature />
          {beats.map((b, i) => {
            const notes = bass ? b.left : b.right;
            const x = 123 + i * 84;
            const duration = bass
              ? i === 0
                ? 3
                : i === 1 && !beats[2].left.length
                  ? 2
                  : 1
              : b.duration;
            return (
              <g key={x}>
                <Stack
                  notes={notes}
                  x={x}
                  bass={bass}
                  signature
                  duration={duration}
                />
                {names && notes.length > 0 && (
                  <text
                    x={x}
                    y={bass ? 136 : -42}
                    textAnchor="middle"
                    fontSize={notes.length > 3 ? 10 : 12}
                    fill="var(--site-accent)"
                  >
                    {notes.map(nameOf).join(" ")}
                  </text>
                )}
              </g>
            );
          })}
          {!bass &&
            !beats[0].right.length &&
            (beats[1].right.length ? (
              <path
                transform="translate(123 8)"
                d="M-4 0L4 11L-1 17L5 25Q-5 21 0 33Q-10 22 0 22L-5 16L0 10Z"
              />
            ) : (
              <rect x="201" y="12" width="13" height="6" />
            ))}
        </g>
      ))}
      {guide && (
        <g fill="var(--site-accent)" fontSize="12">
          <text x="10" y="168">
            C4
          </text>
          <path
            d="M35 120h22M35 208h22M46 122v84"
            stroke="currentColor"
            strokeDasharray="3 3"
          />
        </g>
      )}
    </svg>
  );
}
