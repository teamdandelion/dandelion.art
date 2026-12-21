// Erik Satie, Gymnopédie No. 1. Public domain, Evin Robertson, Mutopia-2000/11/01-37.
// https://www.ibiblio.org/mutopia/ftp/SatieE/gymnopedie_1/gymnopedie_1.ly
// Harmonic guide, then MIDI pitches by beat. Sustained ties are written in each bar.
type Measure = [string, number[], number[], number[]];
const score: Measure[] = [
  ["Gmaj7", [43], [59, 62, 66], []],
  ["Dmaj7", [38], [57, 61, 66], []],
  ["Gmaj7", [43], [59, 62, 66], []],
  ["Dmaj7", [38], [57, 61, 66], []],
  ["Gmaj7", [43], [59, 62, 66, 78], [81]],
  ["Dmaj7", [38, 79], [57, 61, 66, 78], [73]],
  ["Gmaj7", [43, 71], [59, 62, 66, 73], [74]],
  ["Dmaj7", [38, 69], [57, 61, 66], []],
  ["Gmaj7", [43, 66], [59, 62, 66], []],
  ["Dmaj7", [38, 66], [57, 61, 66], []],
  ["Gmaj7", [43, 66], [59, 62, 66], []],
  ["Dmaj7", [38, 66], [57, 61, 66], []],
  ["Gmaj7", [43], [59, 62, 66, 78], [81]],
  ["Dmaj7", [38, 79], [57, 61, 66, 78], [73]],
  ["Gmaj7", [43, 71], [59, 62, 66, 73], [74]],
  ["Dmaj7", [38, 69], [57, 61, 66], []],
  ["F♯m", [42, 73], [57, 61, 66], []],
  ["Bm", [35, 78], [59, 62, 66], []],
  ["Em", [40, 64], [55, 59], []],
  ["Em", [40, 64], [59, 62, 67], []],
  ["Dm", [38, 64], [53, 57, 62], []],
  ["Am", [33, 69], [57, 60, 64, 71], [72]],
  ["Em/D", [38, 76], [55, 59, 64, 74], [71]],
  ["Em7/D", [38, 74], [50, 55, 59, 64, 72], [71]],
  ["D9(no3)", [38, 74], [48, 52, 57, 62], []],
  ["D7", [38, 74], [48, 54, 57, 62], [74]],
  ["Dm7", [38, 76], [57, 60, 65, 77], [79]],
  ["Am/D", [38, 81], [57, 60, 64, 72], [74]],
  ["Em7/D", [38, 76], [50, 55, 59, 64, 74], [71]],
  ["D9(no3)", [38, 74], [48, 52, 57, 62], []],
  ["D7", [38, 74], [48, 54, 57, 62], [74]],
  ["Em", [40, 79], [59, 64, 67], []],
  ["F♯m", [42, 78], [57, 61, 66], []],
  ["Bm", [35, 71], [59, 62, 66, 69], [71]],
  ["A/E", [40, 73], [61, 64, 69, 74], [76]],
  ["F♯m/E", [40, 73], [57, 61, 66, 69, 74], [76]],
  ["Em11", [40, 66], [47, 57, 62], [52, 59, 62, 67]],
  ["Am7", [45, 55, 60, 64, 69, 72], [], []],
  ["D", [38, 45, 50, 62, 66, 69, 74], [], []],
  ["Em", [40, 79], [59, 64, 67], []],
  ["Dm/E", [40, 77], [57, 62, 65, 69], []],
  ["F/E", [40, 71], [57, 60, 65, 72], [77]],
  ["Am/E", [40, 76], [60, 64, 69, 74], [72]],
  ["F/E", [40, 76], [57, 60, 65, 69, 74], [72]],
  ["Em11(♭9)", [40, 65], [47, 57, 62], [52, 59, 62, 67]],
  ["Am7", [45, 55, 60, 64, 69, 72], [], []],
  ["Dm", [38, 45, 50, 62, 65, 69, 74], [], []],
];
export const bars = [
  ...score.slice(0, 39),
  ...score.slice(0, 31),
  ...score.slice(39),
];
export function measure(index: number) {
  const [chord, a, b, c] = bars[index];
  const source = index < 39 ? index : index < 70 ? index - 39 : index - 31;
  const tied = [9, 10, 11, 19, 20, 25, 30].includes(source);
  const beats = [a, b, c].map((notes, i) => {
    const split = i === 0 ? 60 : source === 33 && i === 1 ? 69 : 70;
    const left = notes.filter((n) => n < split);
    const right = notes.filter((n) => n >= split);
    const duration =
      i === 0 && (!c.length || source === 36 || source === 44)
        ? 3
        : i === 0 && tied
          ? 2
          : 1;
    return { left, right, hold: i === 0 ? tied : false, duration };
  });
  const active = (i: number) =>
    beats
      .slice(0, i + 1)
      .flatMap((b, j) => [
        ...(j === 0 || j === i || !beats[2].left.length ? b.left : []),
        ...(j + b.duration > i ? b.right : []),
      ]);
  return { chord, beats, active };
}
export const nameOf = (n: number) =>
  ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"][n % 12] +
  (Math.floor(n / 12) - 1);
export const position = (n: number) =>
  7 * Math.floor(n / 12) + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][n % 12];
export function deck(level: number, bass: boolean) {
  const white = Array.from({ length: 72 }, (_, i) => i + 24).filter(
    (n) => !nameOf(n).includes("♯"),
  );
  const inStaff = white.filter((n) =>
    bass ? n >= 43 && n <= 60 : n >= 60 && n <= 81,
  );
  if (level === 0) return (bass ? [48, 53, 60] : [60, 67, 72]).map((n) => [n]);
  if (level === 1) return inStaff.map((n) => [n]);
  if (level === 2)
    return inStaff
      .slice(0, -4)
      .map((n, i) => [n, inStaff[i + 2], inStaff[i + 4]]);
  const groups = bars
    .flatMap((_, i) => measure(i).beats.map((b) => (bass ? b.left : b.right)))
    .filter((ns) => ns.length);
  return [...new Map(groups.map((ns) => [ns.join(), ns])).values()];
}
