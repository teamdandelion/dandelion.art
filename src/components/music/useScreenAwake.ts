import { useEffect } from "react";

/** Song-scoped: never fight an OS release or keep another page awake. */
export function useScreenAwake(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !("wakeLock" in navigator)) return;
    let disposed = false;
    let generation = 0;
    let pending = false;
    let lock: WakeLockSentinel | undefined;
    const release = () => {
      generation++;
      const previous = lock;
      lock = undefined;
      void previous?.release().catch(() => {});
    };
    const acquire = async () => {
      if (disposed || pending || lock || document.visibilityState !== "visible")
        return;
      pending = true;
      const requested = generation;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (
          disposed ||
          requested !== generation ||
          document.visibilityState !== "visible"
        ) {
          await next.release();
        } else {
          lock = next;
          next.addEventListener(
            "release",
            () => {
              if (lock === next) lock = undefined;
            },
            { once: true },
          );
        }
      } catch {
        // Unsupported contexts, battery saving and denied permission are normal.
      } finally {
        pending = false;
        // A hide/show cycle may have occurred while the request was in flight.
        if (!disposed && requested !== generation) void acquire();
      }
    };
    const visibility = () => {
      if (document.visibilityState === "visible") void acquire();
      else release();
    };
    document.addEventListener("visibilitychange", visibility);
    void acquire();
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", visibility);
      release();
    };
  }, [enabled]);
}
