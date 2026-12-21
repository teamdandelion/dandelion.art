import { useEffect, useState } from "react";

export default function OfflineStatus({
  onAttention,
}: {
  onAttention?: (value: boolean) => void;
}) {
  const [status, setStatus] = useState("Preparing offline reference…");
  useEffect(() => {
    onAttention?.(/failed|unavailable/i.test(status));
  }, [status, onAttention]);
  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      setStatus("Offline storage is unavailable in this browser.");
      return;
    }
    let disposed = false;
    let reg: ServiceWorkerRegistration | undefined;
    let originalController = navigator.serviceWorker.controller;
    const refresh = () => {
      if (disposed) return;
      if (reg?.active)
        setStatus(
          navigator.onLine ? "Available offline" : "Offline · reference ready",
        );
    };
    const watch = () => {
      const worker = reg?.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "redundant" && !reg?.active && !disposed)
          setStatus("Offline download failed. Reconnect and reload to retry.");
        refresh();
      });
    };
    const check = () => {
      refresh();
      if (reg && navigator.onLine && !document.hidden && !reg.installing) {
        // Transient network failures leave the current offline build intact.
        void reg.update().catch(() => {});
      }
    };
    navigator.serviceWorker
      .register("/music/sw.js", { scope: "/music/", updateViaCache: "none" })
      .then((value) => {
        if (disposed) return;
        reg = value;

        reg.addEventListener("updatefound", watch);
        watch();
        if (reg.active) check();
        navigator.serviceWorker.ready.then(refresh);
      })
      .catch(() => {
        if (!disposed)
          setStatus(
            "Offline download unavailable. Reconnect and reload to retry.",
          );
      });
    window.addEventListener("online", check);
    window.addEventListener("offline", refresh);
    document.addEventListener("visibilitychange", check);
    const interval = window.setInterval(check, 5 * 60_000);

    let pending = false;
    let retry: number | undefined;
    const reloadWhenIdle = () => {
      if (document.querySelector('[data-music-playing="true"]')) {
        retry = window.setTimeout(reloadWhenIdle, 1000);
        return;
      }
      location.reload();
    };
    const controllerChanged = () => {
      const next = navigator.serviceWorker.controller;
      if (!next || next === originalController || pending) return;
      // First install claims the already-current document.
      if (!originalController) {
        originalController = next;
        refresh();
        return;
      }
      pending = true;
      reloadWhenIdle();
    };
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      controllerChanged,
    );
    return () => {
      disposed = true;
      reg?.removeEventListener("updatefound", watch);
      window.clearInterval(interval);
      window.clearTimeout(retry);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
      window.removeEventListener("offline", refresh);
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        controllerChanged,
      );
    };
  }, []);
  return (
    <aside className="music-offline">
      <output>{status}</output>
    </aside>
  );
}
