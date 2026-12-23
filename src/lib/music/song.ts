import { parseChordSelection } from "./analysis.ts";
import { CHROMATIC_ROOTS } from "./cheat-sheet.ts";
import { formatNote, makeChord, pitchClassNumber } from "./index.ts";

/** A chord sounds at the beginning of its lyric segment; empty text is instrumental. */
export type SongSegment = { text: string; chord?: string };
export type SongLine = { segments: SongSegment[] };
export type SongSection = { title: string; lines: SongLine[] };
export type Song = {
  id: string;
  title: string;
  artist: string;
  source: string;
  note?: string;
  sections: SongSection[];
};

/** Derive the vocabulary from the score so it cannot drift out of sync. */
export function songChords(song: Song): string[] {
  return [
    ...new Set(
      song.sections.flatMap((section) =>
        section.lines.flatMap((line) =>
          line.segments.flatMap((segment) =>
            segment.chord ? [segment.chord] : [],
          ),
        ),
      ),
    ),
  ];
}

export function transposeSong(song: Song, steps: number): Song {
  if (!steps) return song;
  const shift = (pitch: number) => (pitch + steps + 12) % 12;
  const symbols = new Map<string, string>();
  for (const symbol of songChords(song)) {
    const selection = parseChordSelection(symbol);
    if (!selection) throw new Error(`Invalid song chord: ${symbol}`);
    const { chord, bass } = selection;
    const next = makeChord(
      CHROMATIC_ROOTS[shift(pitchClassNumber(chord.root))],
      chord.quality,
    );
    // Spell the bass as a chord tone (e.g. D/F♯ rather than D/G♭).
    const tone =
      bass &&
      next.tones.find(
        (t) => pitchClassNumber(t.note) === shift(pitchClassNumber(bass)),
      );
    symbols.set(
      symbol,
      next.symbol + (tone ? `/${formatNote(tone.note)}` : ""),
    );
  }
  return {
    ...song,
    sections: song.sections.map((section) => ({
      ...section,
      lines: section.lines.map((line) => ({
        segments: line.segments.map((segment) =>
          segment.chord
            ? { ...segment, chord: symbols.get(segment.chord) }
            : segment,
        ),
      })),
    })),
  };
}
