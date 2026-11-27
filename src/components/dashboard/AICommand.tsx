import type { PanelId } from "../../lib/preferences.ts";
import { CommandSurface } from "../command/CommandSurface.tsx";
import { GlassCard } from "../ui/GlassCard.tsx";

export function AICommand({ dragId }: { dragId?: PanelId }) {
  return (
    <GlassCard dragId={dragId} title="AI command">
      <CommandSurface variant="panel" />
    </GlassCard>
  );
}
