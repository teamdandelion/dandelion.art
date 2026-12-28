import { useEffect, useMemo, useState } from "react";
import {
  type Chord,
  chordFormula,
  type FrettedInstrument,
  formatNote,
  INSTRUMENTS,
  keyContext,
  midi,
  parseNote,
  realizeFingering,
} from "../../lib/music";
import {
  analyzeCoverage,
  parseChordSelection,
  voicingSymbol,
} from "../../lib/music/analysis";
import { chart, chartShape } from "../../lib/music/chord-chart";
import { KEY_ROOTS } from "../../lib/music/preferences";
import { chordHref, parseVoicingLink } from "../../lib/music/voicing-link";
import { searchVoicings } from "../../lib/music/voicing-search";
import { useMusicPreferences } from "./MusicSettings";
import { PlayButton } from "./VoicingPlayback";
import VoicingWidget from "./VoicingWidget";
import "./chord-atlas.css";
import "./chord-cheat-sheet.css";
import "./chord-detail.css";

function Detail({
  chord,
  instrument,
  params,
}: {
  chord: Chord;
  instrument: FrettedInstrument;
  params: URLSearchParams;
}) {
  const chartSelection = useMemo(() => {
    const fingers = params.get("fingers");
    const link = parseVoicingLink(params);
    if (!fingers || link?.instrument.id !== instrument.id) return;
    return chart
      .filter((entry) => entry.chord.id === chord.id)
      .map((entry) => chartShape(entry, instrument))
      .find(
        (s) =>
          s.frets.join() === link.frets.join() &&
          s.fingers.map((f) => f ?? 0).join("") === fingers,
      );
  }, [params, instrument, chord]);
  const shapes = useMemo(() => {
    const found = searchVoicings(chord, instrument);
    if (chartSelection)
      return [
        chartSelection,
        ...found.filter((s) => s.frets.join() !== chartSelection.frets.join()),
      ];
    const linked = parseVoicingLink(params);
    if (!linked || linked.instrument.id !== instrument.id) return found;
    try {
      const shape = realizeFingering(chord, linked.frets, instrument);
      if (
        !analyzeCoverage(
          chord,
          shape.voicing.voices.map((v) => midi(v.pitch)),
        )
      )
        return found;
      const same = (s: typeof shape) =>
        s.frets.join(",") === shape.frets.join(",");
      return [found.find(same) ?? shape, ...found.filter((s) => !same(s))];
    } catch {
      return found;
    }
  }, [chord, instrument, params, chartSelection]);
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(6);
  const selected = shapes[index];
  const formula = chordFormula(chord.quality);
  const keys = useMemo(
    () =>
      (["major", "natural-minor"] as const).flatMap((mode) =>
        KEY_ROOTS[mode]
          .filter(
            (tonic) =>
              keyContext(chord, { tonic: parseNote(tonic), mode })
                .fitsPitchClasses,
          )
          .map(
            (tonic) =>
              `${formatNote(parseNote(tonic))} ${mode === "major" ? "major" : "natural minor"}`,
          ),
      ),
    [chord],
  );
  useEffect(() => {
    document.title = `${chord.symbol} · ${instrument.name} — dandelion.art`;
    if (selected)
      window.history.replaceState(
        window.history.state,
        "",
        chordHref(instrument, selected.frets, chord.symbol) +
          (selected === chartSelection
            ? `&fingers=${params.get("fingers")}`
            : ""),
      );
  }, [selected, chord, instrument, chartSelection, params]);
  return (
    <>
      <header className="cd-heading">
        <h1>{chord.symbol}</h1>
        <p>
          {formula.name} · {instrument.name}
        </p>
        <p className="cd-tones">
          {chord.tones.map((t) => formatNote(t.note)).join(" · ")}
        </p>
        <p>{formula.description}</p>
      </header>
      <section aria-label="Selected voicing" className="cd-selected">
        {selected ? (
          <>
            <VoicingWidget
              title={voicingSymbol(chord, selected.voicing)}
              chord={chord}
              fingering={selected}
              instrument={instrument}
              navigation={{
                index,
                count: shapes.length,
                previous: () =>
                  setIndex((index + shapes.length - 1) % shapes.length),
                next: () => setIndex((index + 1) % shapes.length),
              }}
            />
            <div>
              <PlayButton voicing={selected.voicing} />
            </div>
          </>
        ) : (
          <p>No playable voicings found for this instrument.</p>
        )}
      </section>
      <section className="cd-keys">
        <h2>Keys containing this chord</h2>
        <p>
          {keys.length
            ? keys.join(" · ")
            : "No major or natural-minor scale contains every chord tone."}
        </p>
        <small>
          All chord tones fit these scales. Other keys can still use it as a
          borrowed or passing chord.
        </small>
      </section>
      <section aria-label="Voicing library">
        <h2>Voicings</h2>
        <div className="cd-grid">
          {shapes.slice(0, count).map((shape, i) => (
            <div className="cd-shape" key={shape.id}>
              <VoicingWidget
                title={`${i + 1} · ${voicingSymbol(chord, shape.voicing)}`}
                chord={chord}
                fingering={shape}
                instrument={instrument}
                selection={{
                  label: `Select voicing ${i + 1}`,
                  selected: index === i,
                  onSelect: () => setIndex(i),
                }}
              />
            </div>
          ))}
        </div>
        {count < shapes.length && (
          <button
            className="ca-button"
            type="button"
            onClick={() => setCount((n) => n + 6)}
          >
            More voicings
          </button>
        )}
      </section>
    </>
  );
}

export default function ChordDetail() {
  const { instrument: saved, ready } = useMusicPreferences();
  const [params, setParams] = useState<URLSearchParams | null>(null);
  useEffect(() => setParams(new URLSearchParams(window.location.search)), []);
  const chord = useMemo(
    () =>
      params ? parseChordSelection(params.get("chord") ?? "C")?.chord : null,
    [params],
  );
  const instrument =
    INSTRUMENTS.find((i) => i.id === params?.get("instrument")) ?? saved;
  return (
    <article className="chord-atlas chord-detail">
      <nav className="cs-nav">
        <a href="/music/chords">← Chords</a>
      </nav>
      {ready &&
        params &&
        (chord ? (
          <Detail
            key={`${chord.id}:${instrument.id}`}
            chord={chord}
            instrument={instrument}
            params={params}
          />
        ) : (
          <p>
            That chord isn’t recognized.{" "}
            <a href="/music/chords">Browse chords</a>.
          </p>
        ))}
    </article>
  );
}
