import assert from "node:assert/strict";
import test from "node:test";
import {
  describePitch,
  noteName,
  vocalDetector,
} from "../src/lib/music/vocal-pitch.ts";

test("tracks sustained notes with a stronger second harmonic", () => {
  for (const rate of [44100, 48000, 96000]) {
    const detector = vocalDetector(rate);
    for (const hz of [65.41, 98, 147, 220, 261.63, 440, 659.25, 880, 1046.5]) {
      const signal = Float32Array.from(
        { length: detector.frameSize },
        (_, i) => {
          const phase = (2 * Math.PI * hz * i) / rate;
          return (
            0.22 * Math.sin(phase) +
            0.37 * Math.sin(2 * phase) +
            0.13 * Math.sin(3 * phase)
          );
        },
      );
      const pitch = detector.detect(signal);
      assert.ok(
        pitch && Math.abs(1200 * Math.log2(pitch.hz / hz)) < 5,
        JSON.stringify({ rate, hz, pitch }),
      );
    }
  }
});
test("rejects silence, DC and unpitched noise", () => {
  const detector = vocalDetector(48000);
  const buffer = new Float32Array(detector.frameSize);
  assert.equal(detector.detect(buffer), null);
  assert.equal(detector.detect(buffer.fill(0.1)), null);
  let seed = 123;
  assert.equal(
    detector.detect(
      buffer.map(() => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647 - 0.5;
      }),
    ),
    null,
  );
});
test("reports cents on both sides of concert A", () => {
  for (const cents of [-30, 0, 24]) {
    const pitch = describePitch(440 * 2 ** (cents / 1200));
    assert.equal(noteName(pitch.note), "A4");
    assert.equal(pitch.cents, cents);
  }
});
