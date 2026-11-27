import { useEffect } from "react";
import { PanelGrid } from "../components/dashboard/PanelGrid.tsx";
import { CommandView } from "../components/sections/CommandView.tsx";
import { IntelView } from "../components/sections/IntelView.tsx";
import { NetworkView } from "../components/sections/NetworkView.tsx";
import { SystemsView } from "../components/sections/SystemsView.tsx";
import { useLiveMesh } from "../hooks/useLiveMesh.ts";
import { useSystemStore } from "../store/systemStore.ts";

export function Dashboard() {
  useLiveMesh();
  const section = useSystemStore((state) => state.section);

  useEffect(() => {
    document.querySelector("main")?.scrollTo({ top: 0 });
  }, [section]);

  if (section === "network") return <NetworkView />;
  if (section === "systems") return <SystemsView />;
  if (section === "intel") return <IntelView />;
  if (section === "command") return <CommandView />;

  return <PanelGrid />;
}
