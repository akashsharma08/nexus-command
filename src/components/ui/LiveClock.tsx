import { useEffect, useState } from "react";

function formatTime(date: Date, timeZone?: string) {
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone,
  });
}

export function LiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="font-mono text-[11px] leading-4 text-cyan-100/80">
      <p>
        <span className="mr-2 tracking-[0.18em] text-cyan-300/50">LOCAL</span>
        {formatTime(now)}
      </p>
      <p>
        <span className="mr-2 tracking-[0.18em] text-cyan-300/50">UTC</span>
        {formatTime(now, "UTC")}
      </p>
    </div>
  );
}
