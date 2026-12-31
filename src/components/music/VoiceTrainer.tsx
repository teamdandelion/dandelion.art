import { useCallback, useEffect, useRef, useState } from "react";
import {
  type describePitch,
  noteName,
  vocalDetector,
} from "../../lib/music/vocal-pitch";
import { useMusicPreferences } from "./MusicSettings";
import { useScreenAwake } from "./useScreenAwake";
import "./voice.css";

type Reading = ReturnType<typeof describePitch>;
type Point = { time: number; pitch: number };
const duration = 5000;

function History({
  points,
  time,
  center,
}: {
  points: Point[];
  time: number;
  center: number;
}) {
  const y = (pitch: number) => 100 + (center - pitch) * 28;
  const path = points
    .map(({ pitch, time: t }, i) => {
      const previous = points[i - 1];
      const join =
        previous &&
        t - previous.time < 130 &&
        Math.abs(previous.pitch - pitch) < 2;
      return `${join ? "L" : "M"}${338 - ((time - t) / duration) * 292} ${y(pitch)}`;
    })
    .join(" ");
  const last = points.at(-1);
  return (
    <svg
      viewBox="0 0 350 200"
      role="img"
      aria-label="Pitch over the last five seconds"
    >
      <rect
        x="43"
        y="96"
        width="300"
        height="8"
        rx="4"
        fill="var(--site-soft)"
      />
      {[-3, -2, -1, 0, 1, 2, 3].map((offset) => (
        <g key={offset} transform={`translate(0 ${y(center + offset)})`}>
          <text
            x="32"
            y="4"
            textAnchor="end"
            fontSize="12"
            fill={offset ? "var(--site-muted)" : "var(--site-accent)"}
          >
            {noteName(center + offset)}
          </text>
          <path
            d="M43 0H343"
            stroke={offset ? "var(--site-border)" : "var(--site-accent)"}
            strokeWidth=".8"
            strokeDasharray={offset ? "3 4" : undefined}
          />
        </g>
      ))}
      <path
        d={path}
        stroke="var(--site-accent)"
        strokeWidth="2.6"
        strokeLinejoin="round"
        fill="none"
      />
      {last && last.time === time && (
        <circle cx="338" cy={y(last.pitch)} r="4" fill="var(--site-accent)" />
      )}
    </svg>
  );
}

export default function VoiceTrainer() {
  const [state, setState] = useState<"off" | "waiting" | "listening">("off");
  const [error, setError] = useState("");
  const [reading, setReading] = useState<Reading | null>(null);
  const [history, setHistory] = useState<{
    points: Point[];
    time: number;
    center: number;
  }>({ points: [], time: 0, center: 60 });
  const cleanup = useRef<(() => void) | null>(null);
  const { keepScreenAwake } = useMusicPreferences();
  useScreenAwake(state === "listening" && keepScreenAwake);
  const stop = useCallback(() => {
    cleanup.current?.();
    cleanup.current = null;
    setState("off");
    setReading(null);
  }, []);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", stop);
    document.addEventListener("astro:before-swap", stop);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("astro:before-swap", stop);
      cleanup.current?.();
    };
  }, [stop]);

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      setError(
        "Microphone access requires a supported browser and a secure connection.",
      );
      return;
    }
    setError("");
    setState("waiting");
    setHistory({ points: [], time: 0, center: 60 });
    let closed = false;
    let stream: MediaStream | undefined;
    let context: AudioContext | undefined;
    let frame = 0;
    cleanup.current = () => {
      closed = true;
      cancelAnimationFrame(frame);
      for (const track of stream?.getTracks() ?? []) track.stop();
      void context?.close().catch(() => {});
    };
    try {
      context = new AudioContext();
      // Resume inside the user gesture, before the permission dialog.
      const resumed = context.resume();
      const input = navigator.mediaDevices
        .getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        })
        .then((result) => {
          if (closed) for (const track of result.getTracks()) track.stop();
          else stream = result;
          return result;
        });
      const [source] = await Promise.all([input, resumed]);
      if (closed) return;
      const track = source.getAudioTracks()[0];
      track.addEventListener(
        "ended",
        () => {
          if (closed) return;
          stop();
          setError("The microphone disconnected. Reconnect it and try again.");
        },
        { once: true },
      );
      const detector = vocalDetector(context.sampleRate);
      const analyser = context.createAnalyser();
      analyser.fftSize = detector.frameSize;
      context.createMediaStreamSource(source).connect(analyser);
      // Keep the graph rendering on WebKit without monitoring the mic through speakers.
      const silent = context.createGain();
      silent.gain.value = 0;
      analyser.connect(silent).connect(context.destination);
      const buffer = new Float32Array(detector.frameSize);
      let previous = 0;
      let points: Point[] = [];
      let center = 60;
      const tick = (time: number) => {
        if (closed) return;
        frame = requestAnimationFrame(tick);
        if (time - previous < 45) return;
        previous = time;
        analyser.getFloatTimeDomainData(buffer);
        const current = detector.detect(buffer);
        points = points.filter((p) => time - p.time < duration);
        if (current) {
          center = current.note;
          points.push({ time, pitch: current.pitch });
        }
        setReading(current);
        setHistory({ points, time, center });
      };
      setState("listening");
      frame = requestAnimationFrame(tick);
    } catch (e) {
      if (closed) return;
      stop();
      setError(
        e instanceof Error && e.name === "NotAllowedError"
          ? "Microphone access is blocked. Allow the microphone in your browser’s site settings, then try again."
          : "Couldn’t start the microphone. Check your input device and try again.",
      );
    }
  }
  const active = state !== "off";
  const cents = reading?.cents ?? 0;
  return (
    <article className="voice-trainer" data-music-playing={active}>
      <header>
        <h1>Voice</h1>
        <span>A4 = 440 Hz</span>
      </header>
      <section className="voice-meter" aria-label="Vocal pitch">
        <p aria-live="polite">
          {state === "waiting"
            ? "Waiting for microphone…"
            : state === "off"
              ? "Microphone off"
              : reading
                ? "Listening"
                : "Sing or hum a steady note"}
        </p>
        <output aria-label="Sung note">
          {reading ? noteName(reading.note) : "—"}
        </output>
        <p className="voice-frequency">
          {reading
            ? `${reading.hz.toFixed(1)} Hz · ${Math.abs(cents) <= 5 ? "In tune" : `${Math.abs(cents)} cents ${cents < 0 ? "flat" : "sharp"}`}`
            : " "}
        </p>
        <div className="voice-scale" aria-hidden="true">
          <div>{reading && <i style={{ left: `${50 + cents}%` }} />}</div>
          <span>−50</span>
          <span>0</span>
          <span>+50</span>
        </div>
      </section>
      <button type="button" onClick={active ? stop : start}>
        {state === "waiting"
          ? "Cancel"
          : active
            ? "Stop microphone"
            : "Start microphone"}
      </button>
      {error && <p role="alert">{error}</p>}
      <div className="voice-history">
        <h2>Pitch history</h2>
        <span>5 seconds</span>
      </div>
      <History {...history} />
      <p>Audio stays on this device and isn’t recorded.</p>
    </article>
  );
}
