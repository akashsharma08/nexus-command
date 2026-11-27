import { useEffect, type ReactNode } from "react";
import { useShortcuts } from "../../hooks/useShortcuts.ts";
import { useSystemStore } from "../../store/systemStore.ts";
import { CommandPalette } from "../overlay/CommandPalette.tsx";
import { NotificationCenter } from "../overlay/NotificationCenter.tsx";
import { ShortcutHelp } from "../overlay/ShortcutHelp.tsx";
import { Sidebar } from "./Sidebar.tsx";
import { Topbar } from "./Topbar.tsx";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  useShortcuts();
  const theme = useSystemStore((state) => state.theme);
  const navOpen = useSystemStore((state) => state.navOpen);
  const setNavOpen = useSystemStore((state) => state.setNavOpen);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <div className="nexus-shell relative flex h-screen overflow-hidden text-[var(--nx-ink)]">
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        <div className="nexus-scanline" />
      </div>
      {navOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
        />
      ) : null}
      <Sidebar />
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex min-h-0 flex-1 flex-col overflow-auto p-3 md:p-5">{children}</main>
      </div>
      <CommandPalette />
      <NotificationCenter />
      <ShortcutHelp />
    </div>
  );
}
