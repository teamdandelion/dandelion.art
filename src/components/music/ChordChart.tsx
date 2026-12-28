import {
  type FrettedInstrument,
  formatNote,
  pianoVoicing,
} from "../../lib/music";
import { chart, chartShape } from "../../lib/music/chord-chart";
import { chordHref } from "../../lib/music/voicing-link";
import { PianoDiagram } from "./VoicingPlayback";
import VoicingWidget from "./VoicingWidget";

export default function ChordChart({
  instrument,
}: {
  instrument: FrettedInstrument | null;
}) {
  return (
    <section
      className="cs-chart"
      aria-label="Chord chart"
      data-piano={!instrument}
    >
      {!instrument && (
        <p className="cs-piano-hand">Right hand · 1 thumb · 5 pinky</p>
      )}
      {chart.map((entry) => {
        const { chord, alternate } = entry;
        const key = chord.id + String(alternate);
        if (!instrument) {
          const voicing = pianoVoicing(chord, alternate ? 1 : 0);
          return (
            <div className="cs-chord" key={key}>
              <h3>{chord.symbol}</h3>
              <PianoDiagram compact chord={chord} voicing={voicing} />
              <div className="cs-piano-notes">
                {voicing.voices.map((v, i) => (
                  <span key={v.id}>
                    {formatNote(v.pitch.note)}
                    <b>
                      {
                        (voicing.voices.length === 4
                          ? "1235"
                          : alternate
                            ? "125"
                            : "135")[i]
                      }
                    </b>
                  </span>
                ))}
              </div>
            </div>
          );
        }
        const shape = chartShape(entry, instrument);
        const href =
          chordHref(instrument, shape.frets, chord.symbol) +
          "&fingers=" +
          shape.fingers.map((f) => f ?? 0).join("");
        return (
          <div className="cs-chord" key={key}>
            <VoicingWidget
              title={chord.symbol}
              chord={chord}
              instrument={instrument}
              fingering={shape}
              diagramHref={href}
              showPiano={false}
            />
          </div>
        );
      })}
      {instrument && (
        <div className="cs-chart-key">
          {["Index", "Middle", "Ring", "Pinky"].map((name, i) => (
            <span key={name}>
              <b data-finger={i + 1}>{i + 1}</b>
              {name}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
