import { useCallback, useEffect, useRef, useState } from "react";
import { bars, deck, measure, nameOf } from "../../lib/music/satie";
import { CardStaff, GrandStaff } from "./PianoStaff";
import "./piano.css";

function Keys({ notes }: { notes: number[] }) {
  const whites = Array.from({ length: 61 }, (_, i) => 36 + i).filter(
    (n) => !nameOf(n).includes("♯") && n <= 83,
  );
  if (notes.some((n) => n < 36)) whites.unshift(33, 35);
  return (
    <svg
      viewBox={`0 0 ${whites.length * 12} 66`}
      role="img"
      aria-label={notes.map(nameOf).join(", ")}
    >
      {whites.map((n, i) => (
        <g key={n}>
          <rect
            x={12 * i}
            width="11.5"
            height="64"
            fill={notes.includes(n) ? "#a693ee" : "#f9f8ff"}
            stroke="#494457"
            strokeWidth=".6"
            rx="1.5"
          />
          {n === 60 && (
            <text
              x={12 * i + 6}
              y="59"
              textAnchor="middle"
              fontSize="8"
              fill="#252239"
            >
              C
            </text>
          )}
        </g>
      ))}
      {whites.map(
        (n, i) =>
          nameOf(n + 1).includes("♯") &&
          i < whites.length - 1 && (
            <rect
              key={n}
              x={12 * i + 8}
              width="8"
              height="39"
              rx="1"
              fill={notes.includes(n + 1) ? "#8863ed" : "#262334"}
            />
          ),
      )}
    </svg>
  );
}

function Flashcards({ play }: { play: (notes: number[]) => void }) {
  const [level, setLevel] = useState(3);
  const [side, setSide] = useState(2);
  const [card, setCard] = useState({ bass: true, notes: [59, 62, 66] });
  const [answer, setAnswer] = useState("");
  const [score, setScore] = useState([0, 0]);
  const label = (ns: number[]) =>
    ns.map((n) => nameOf(n).slice(0, -1)).join(" · ");
  const correct = label(card.notes);
  const pool = deck(level, card.bass);
  const answers = [
    ...new Set(
      pool
        .filter(
          (ns) =>
            level !== 3 ||
            Math.min(ns.length, 2) === Math.min(card.notes.length, 2),
        )
        .map(label),
    ),
  ];
  const [slot, setSlot] = useState(2);
  const start = answers.indexOf(correct) + answers.length - slot;
  const choices =
    answers.length <= 7
      ? answers
      : [...answers, ...answers, ...answers].slice(start, start + 6);
  function next(l = level, s = side) {
    const bass = s === 2 ? Math.random() < 0.5 : s === 1;
    setSlot(Math.floor(Math.random() * 6));
    const available = deck(l, bass).filter((ns) => label(ns) !== correct);
    setCard({
      bass,
      notes: available[Math.floor(Math.random() * available.length)],
    });
    setAnswer("");
  }
  function grade(value: string) {
    setAnswer(value);
    setScore(([hits, total]) => [hits + Number(value === correct), total + 1]);
    play(card.notes);
  }
  return (
    <>
      <div className="pr-row">
        <select
          aria-label="Deck"
          value={level}
          onChange={(e) => {
            const l = Number(e.target.value);
            setLevel(l);
            setScore([0, 0]);
            next(l);
          }}
        >
          {[
            "1 · Landmarks",
            "2 · Staff notes",
            "3 · Triads",
            "4 · Gymnopédie",
          ].map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
        <select
          aria-label="Clef"
          value={side}
          onChange={(e) => {
            const s = Number(e.target.value);
            setSide(s);
            setScore([0, 0]);
            next(level, s);
          }}
        >
          {["Treble", "Bass", "Both clefs"].map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <div className="pr-panel">
        <p>
          {card.bass ? "Bass" : "Treble"} ·{" "}
          {card.notes.length > 1 ? "Read from bottom to top" : "Name the note"}
        </p>
        <CardStaff {...card} signature={level === 3} />
        <div className="pr-row">
          {choices.map((c) => (
            <button
              type="button"
              key={c}
              disabled={!!answer}
              aria-pressed={!!answer && c === correct}
              onClick={() => grade(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {answer && (
            <>
              <p>
                {answer === correct
                  ? "Correct"
                  : answer === "?"
                    ? "Answer"
                    : "Review"}{" "}
                · {card.notes.map(nameOf).join(" · ")}
              </p>
              <Keys notes={card.notes} />
            </>
          )}
        </div>
      </div>
      <div className="pr-row">
        <span>
          {score[0]} / {score[1]} correct
        </span>
        {answer ? (
          <button type="button" onClick={() => next()}>
            Next →
          </button>
        ) : (
          <button type="button" onClick={() => grade("?")}>
            Reveal
          </button>
        )}
      </div>
    </>
  );
}

export default function Piano() {
  const [quiz, setQuiz] = useState(false);
  const [tick, setTick] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [tempo, setTempo] = useState(50);
  const [guides, setGuides] = useState([true, true, true]);
  const audio = useRef<AudioContext | null>(null);
  const bar = Math.floor(tick / 3),
    beat = tick % 3;
  const { chord, beats, active } = measure(bar);
  const current = beats[beat];
  const notes = active(beat);
  function unlock() {
    if (!window.AudioContext) return;
    audio.current ??= new AudioContext();
    void audio.current.resume();
  }
  const sound = useCallback((ns: number[], seconds = 1.6) => {
    const ctx = audio.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const n of new Set(ns)) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = 440 * 2 ** ((n - 69) / 12);
      osc.type = "triangle";
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(now + seconds);
    }
  }, []);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  const resumeAt = useRef(0);
  useEffect(() => {
    if (!playing) return;
    const ms = 60000 / tempo;
    const b = measure(Math.floor(tick / 3)).beats[tick % 3];
    sound(b.left, (ms / 1000) * (tick % 3 === 0 ? 3 : 2));
    if (!b.hold || tick === resumeAt.current)
      sound(b.right, (ms / 1000) * b.duration);
    const id = setTimeout(() => {
      if (tick + 1 === bars.length * 3) setPlaying(false);
      else setTick(tick + 1);
    }, ms);
    return () => clearTimeout(id);
  }, [playing, tick, tempo, sound]);
  function stop() {
    setPlaying(false);
    void audio.current?.close();
    audio.current = null;
  }
  function jump(i: number) {
    stop();
    setTick(i * 3);
  }
  return (
    <article className="piano-read">
      <div className="pr-row">
        <button
          type="button"
          aria-pressed={!quiz}
          onClick={() => setQuiz(false)}
        >
          Score
        </button>
        <button
          type="button"
          aria-pressed={quiz}
          onClick={() => {
            stop();
            setQuiz(true);
          }}
        >
          Flashcards
        </button>
      </div>
      {quiz ? (
        <Flashcards
          play={(ns) => {
            unlock();
            sound(ns);
          }}
        />
      ) : (
        <>
          <header>
            <h1>Gymnopédie No. 1</h1>
            <p>Erik Satie · D major · 3/4</p>
          </header>
          <div className="pr-row">
            {["Landmarks", "Notes", "Chords"].map((v, i) => (
              <button
                key={v}
                type="button"
                aria-pressed={guides[i]}
                onClick={() =>
                  setGuides(guides.map((g, k) => (k === i ? !g : g)))
                }
              >
                {v}
              </button>
            ))}
          </div>
          <div className="pr-panel">
            <div className="pr-row pr-measure">
              {guides[2] && <h2>{chord}</h2>}
              <button
                type="button"
                aria-label="Previous measure"
                disabled={!bar}
                onClick={() => jump(bar - 1)}
              >
                ←
              </button>
              <select
                aria-label="Measure"
                value={bar}
                onChange={(e) => jump(Number(e.target.value))}
              >
                {bars.map((m, i) => (
                  <option key={`bar-${i + 1}-${m[0]}`} value={i}>
                    Bar {i + 1} / {bars.length}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Next measure"
                disabled={bar === bars.length - 1}
                onClick={() => jump(bar + 1)}
              >
                →
              </button>
            </div>
            <GrandStaff
              bar={bar}
              beat={beat}
              guide={guides[0]}
              names={guides[1]}
            />
            <div className="pr-row">
              {beats.map((b, i) => (
                <button
                  key={`beat-${i + 1}-${b.left}`}
                  type="button"
                  aria-pressed={beat === i}
                  onClick={() => {
                    stop();
                    setTick(bar * 3 + i);
                    unlock();
                    sound(active(i));
                  }}
                >
                  Beat {i + 1}
                </button>
              ))}
            </div>
            <Keys notes={notes} />
          </div>
          <div className="pr-row">
            <button
              type="button"
              className="pr-play"
              onClick={() => {
                if (playing) stop();
                else {
                  unlock();
                  resumeAt.current = tick;
                  setPlaying(true);
                }
              }}
            >
              {playing ? "Ⅱ Pause" : "▶ Play"}
            </button>
            <select
              aria-label="Tempo"
              value={tempo}
              onChange={(e) => {
                stop();
                setTempo(Number(e.target.value));
              }}
            >
              {[35, 50, 60, 70].map((n) => (
                <option key={n} value={n}>
                  {n} bpm
                </option>
              ))}
            </select>
          </div>
          <p>
            {current.hold
              ? "Tie · keep holding the melody. "
              : !notes.length
                ? "Hold through this beat. "
                : ""}
            {bar < 16
              ? "Beat 1 plays the bass. On beat 2, jump to the chord. Keep F♯ on top."
              : "Read the highlighted beat from the bottom up."}
          </p>
          <p>
            Practice reduction · repeats written out · keyboard shows each
            beat’s notes.{" "}
            <a href="https://www.ibiblio.org/mutopia/ftp/SatieE/gymnopedie_1/gymnopedie_1-a4.pdf">
              Full score ↗
            </a>
          </p>
        </>
      )}
    </article>
  );
}
