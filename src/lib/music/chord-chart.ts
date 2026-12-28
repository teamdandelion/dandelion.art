import {
  BARITONE,
  type Fingering,
  type FrettedInstrument,
  parseChord,
  realizeFingering,
  UKULELE,
} from "./index.ts";

// Each pair is frets/fingers in course order. 0 is open, x is muted.
// Repeated fingers form a barre. Keep duplicate slots for alternate techniques.
const rows = [
  // Symbol   GCEA          DGBE          EADGBE
  ["C", "0003/0003", "2010/2010", "x32010/x32010"],
  ["C7", "0001/0001", "2310/2310", "x32310/x32410"],
  ["Am", "2000/2000", "2210/2310", "x02210/x02310"],
  ["Am7", "0000/0000", "5555/1111", "x02010/x02010"],
  ["G", "0232/0132", "0003/0003", "320003/210003"],
  ["G7", "0212/0213", "0001/0001", "320001/320001"],

  ["F", "2010/2010", "3211/3211", "133211/134211"],
  ["F7", "2310/2310", "1211/1211", "131211/131211"],
  ["F7", "2313/2314", "3545/1324", "x8786x/x3241x"],
  ["Em", "0432/0321", "2000/2000", "022000/023000"],
  ["Em", "4432/3421", "5453/3241", "x79987/x13421"],
  ["Em7", "0202/0103", "0000/0000", "020000/020000"],

  ["D", "2220/1230", "0232/0132", "xx0232/xx0132"],
  // The open Hawaiian D7 in the reference omits the root.
  ["D7", "2020/1020", "0212/0213", "xx0212/xx0213"],
  ["Dm", "2210/2310", "0231/0241", "xx0231/xx0241"],
  ["Dm7", "2213/2314", "0211/0211", "xx0211/xx0211"],
  ["A", "2100/2100", "2220/1230", "x02220/x01230"],
  ["A7", "0100/0100", "2223/1112", "x02020/x01020"],

  ["Gm", "0231/0231", "0333/0111", "355333/134111"],
  ["Gm7", "0211/0312", "3333/1111", "353333/131111"],
  ["Gm7", "0211/0211", "5766/1423", "3x3333/2x1111"],
  ["E", "4442/2341", "2100/2100", "022100/023100"],
  ["E", "4447/1114", "6454/3121", "x79997/x13331"],
  ["E7", "1202/1203", "0100/0100", "020100/020100"],

  ["B", "4322/3211", "4442/2341", "x24442/x13331"],
  ["B7", "4320/3210", "1202/1203", "x21202/x21304"],
  ["Bm", "4222/3111", "4432/3421", "x24432/x13421"],
  ["Bm7", "2222/1111", "0202/0103", "x24232/x13121"],
  ["Bb", "3211/3211", "3331/2341", "x13331/x13331"],
  ["Bb7", "1211/1211", "3334/1114", "x13131/x13141"],

  ["F#m", "2120/2130", "4222/3111", "244222/134111"],
  ["Cm", "0333/0111", "5543/3421", "x35543/x13421"],
  ["G#m", "4342/3241", "6444/3111", "466444/134111"],
  ["C#m", "1104/1104", "6654/3421", "x46654/x13421"],
] as const;

export const chart = rows.map(([symbol, uke, baritone, guitar], index) => {
  const chord = parseChord(symbol);
  if (!chord) throw new Error(`Unknown chart chord ${symbol}`);
  return {
    chord,
    uke,
    baritone,
    guitar,
    alternate: rows[index - 1]?.[0] === symbol,
  };
});

export function chartShape(
  entry: (typeof chart)[number],
  instrument: FrettedInstrument,
) {
  const pair =
    instrument.id === UKULELE.id
      ? entry.uke
      : instrument.id === BARITONE.id
        ? entry.baritone
        : entry.guitar;
  const [frets, fingers] = pair.split("/");
  const shape = realizeFingering(
    entry.chord,
    Array.from(frets, (f) => (f === "x" ? null : Number(f))),
    instrument,
  );
  shape.fingers = Array.from(
    fingers,
    (f) => Number(f) || null,
  ) as Fingering["fingers"];
  for (const finger of [1, 2, 3, 4] as const) {
    const first = fingers.indexOf(String(finger)),
      last = fingers.lastIndexOf(String(finger));
    if (first !== last)
      shape.barres.push({
        finger,
        fret: Number(frets[first]),
        fromCourse: instrument.courses[first].number,
        toCourse: instrument.courses[last].number,
      });
  }
  return shape;
}
