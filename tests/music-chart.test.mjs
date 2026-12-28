import assert from "node:assert/strict";
import test from "node:test";
import { chart, chartShape } from "../src/lib/music/chord-chart.ts";
import { INSTRUMENTS, UKULELE } from "../src/lib/music/index.ts";

test("chart finger assignments match frets, barres and chord tones", () => {
  for (const entry of chart)
    for (const instrument of INSTRUMENTS) {
      const shape = chartShape(entry, instrument);
      const label = `${instrument.id} ${entry.chord.symbol}`;
      assert.equal(shape.frets.length, instrument.courses.length, label);
      assert.equal(shape.fingers.length, shape.frets.length, label);
      shape.fingers.forEach((finger, i) => {
        assert.equal(Boolean(finger), Boolean(shape.frets[i]), label);
        if (finger) assert.ok(finger >= 1 && finger <= 4);
      });
      for (const barre of shape.barres) {
        const start = shape.fingers.indexOf(barre.finger),
          end = shape.fingers.lastIndexOf(barre.finger);
        for (let i = start; i <= end; i++) {
          assert.ok(shape.frets[i] >= barre.fret, label);
          if (shape.fingers[i] === barre.finger)
            assert.equal(shape.frets[i], barre.fret, label);
        }
      }
      const tones = new Set(shape.voicing.voices.map((v) => v.toneDegree));
      for (const t of entry.chord.tones) {
        if (t.degree === 5 && entry.chord.quality === "7") continue;
        if (
          instrument === UKULELE &&
          entry.chord.symbol === "D7" &&
          t.degree === 1
        )
          continue;
        assert.ok(tones.has(t.degree), label);
      }
    }
});
