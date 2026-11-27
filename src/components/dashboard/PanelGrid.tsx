import type { ReactNode } from "react";
import { clsx } from "clsx";
import type { PanelId } from "../../lib/preferences.ts";
import { useSystemStore } from "../../store/systemStore.ts";
import { ActivityFeed } from "./ActivityFeed.tsx";
import { AICommand } from "./AICommand.tsx";
import { GlobeView } from "./GlobeView.tsx";
import { NetworkTraffic } from "./NetworkTraffic.tsx";
import { NodeIntel } from "./NodeIntel.tsx";
import { SystemMetrics } from "./SystemMetrics.tsx";

const spans: Record<PanelId, string> = {
  globe: "xl:col-span-7",
  intel: "xl:col-span-5",
  traffic: "xl:col-span-7",
  metrics: "xl:col-span-5",
  activity: "xl:col-span-7",
  command: "xl:col-span-5",
};

function panelView(id: PanelId): ReactNode {
  if (id === "globe") return <GlobeView dragId={id} />;
  if (id === "intel") return <NodeIntel dragId={id} />;
  if (id === "traffic") return <NetworkTraffic dragId={id} />;
  if (id === "metrics") return <SystemMetrics dragId={id} />;
  if (id === "activity") return <ActivityFeed dragId={id} limit={8} />;
  return <AICommand dragId={id} />;
}

export function PanelGrid() {
  const order = useSystemStore((state) => state.panelOrder);
  const movePanel = useSystemStore((state) => state.movePanel);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {order.map((id) => (
        <div
          key={id}
          className={clsx("min-w-0", spans[id])}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const from = event.dataTransfer.getData("text/plain");
            if (from === "globe" || from === "intel" || from === "traffic" || from === "metrics" || from === "activity" || from === "command") {
              movePanel(from, id);
            }
          }}
        >
          {panelView(id)}
        </div>
      ))}
    </div>
  );
}
