const names = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
export function noteName(midi: number) {
  return names[midi % 12] + (Math.floor(midi / 12) - 1);
}

export function describePitch(hz: number) {
  const pitch = 69 + 12 * Math.log2(hz / 440);
  const note = Math.round(pitch);
  return { pitch, note, hz, cents: Math.round((pitch - note) * 100) };
}

// YIN difference function over a rolling microphone window. Reuse the buffers
// and average adjacent samples to keep the cost bounded on phones.
export function vocalDetector(sampleRate: number) {
  const stride = Math.max(1, Math.floor(sampleRate / 12000));
  const rate = sampleRate / stride;
  const limit = Math.ceil(rate / 60);
  const size = 2 * limit;
  const signal = new Float32Array(size + limit + 1);
  const difference = new Float32Array(limit + 2);
  const frameSize = 2 ** Math.ceil(Math.log2(signal.length * stride));
  function detect(frame: Float32Array) {
    let sum = 0,
      energy = 0;
    for (
      let i = 0, j = frame.length - signal.length * stride;
      i < signal.length;
      i++
    ) {
      let value = 0;
      for (let n = 0; n < stride; n++) value += frame[j++];
      value /= stride;
      signal[i] = value;
      sum += value;
      energy += value * value;
    }
    if (energy / signal.length - (sum / signal.length) ** 2 < 0.003 ** 2)
      return null;
    let cumulative = 0;
    for (let lag = 1; lag <= limit + 1; lag++) {
      let squared = 0;
      for (let i = 0; i < size; i++) {
        const delta = signal[i] - signal[i + lag];
        squared += delta * delta;
      }
      cumulative += squared;
      difference[lag] = squared;
      // Take the first convincing minimum to avoid subharmonics.
      const period = lag - 1;
      if (period < Math.floor(rate / 1100)) continue;
      const a = difference[period - 1],
        b = difference[period],
        c = difference[lag];
      // Normalize for the confidence threshold only. Interpolate on the raw
      // differences so normalization does not bias the pitch sharp.
      if (b * period >= 0.16 * (cumulative - c) || b >= a || b > c) continue;
      const refined = period + (a - c) / (2 * (a - 2 * b + c));
      const hz = rate / refined;
      return hz >= 60 && hz <= 1100 ? describePitch(hz) : null;
    }
    return null;
  }
  return { frameSize, detect };
}
