import { useEffect } from "react";
import { useSystemStore } from "../store/systemStore.ts";
import type { Metric, SystemStatus } from "../types/index.ts";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function statusFor(value: number): SystemStatus {
  if (value > 90) return "alert";
  if (value > 75) return "degraded";
  return "online";
}

export function useSystemMetrics() {
  const metrics = useSystemStore((state) => state.metrics);
  const history = useSystemStore((state) => state.history);
  const setMetrics = useSystemStore((state) => state.setMetrics);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = useSystemStore.getState().metrics;
      const next: Metric[] = current.map((metric) => {
        const value = Number(clamp(metric.value + (Math.random() - 0.45) * 3, 4, 99).toFixed(1));
        return {
          ...metric,
          value,
          change: Number((value - metric.value).toFixed(1)),
          status: statusFor(value),
        };
      });

      const byId = Object.fromEntries(next.map((metric) => [metric.id, metric.value]));
      setMetrics(next, {
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        cpu: byId.cpu ?? 0,
        memory: byId.memory ?? 0,
        network: byId.network ?? 0,
      });
    }, 2200);

    return () => window.clearInterval(timer);
  }, [setMetrics]);

  return { metrics, history };
}
