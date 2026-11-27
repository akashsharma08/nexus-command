import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { suggestedPrompts } from "../../ai/prompts.ts";
import { retryPrompt, stopPrompt, submitPrompt } from "../../ai/streamReply.ts";
import { useSystemStore } from "../../store/systemStore.ts";
import { Markdown } from "../ui/Markdown.tsx";

interface CommandSurfaceProps {
  variant: "panel" | "terminal";
}

export function CommandSurface({ variant }: CommandSurfaceProps) {
  const messages = useSystemStore((state) => state.messages);
  const history = useSystemStore((state) => state.commandHistory);
  const aiBusy = useSystemStore((state) => state.aiBusy);
  const nodes = useSystemStore((state) => state.nodes);
  const selectedNodeId = useSystemStore((state) => state.selectedNodeId);
  const selected = nodes.find((node) => node.id === selectedNodeId);
  const [draft, setDraft] = useState("");
  const [historyIndex, setHistoryIndex] = useState(-1);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const tail = messages.at(-1);

  useEffect(() => {
    if (variant === "terminal") inputRef.current?.focus();
  }, [variant]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages.length, tail?.text, tail?.status]);

  function send(text: string) {
    const next = text.trim();
    if (!next || aiBusy) return;
    submitPrompt(next);
    setDraft("");
    setHistoryIndex(-1);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    send(draft);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    if (history.length === 0) return;
    event.preventDefault();
    if (event.key === "ArrowUp") {
      const next = historyIndex < 0 ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(next);
      setDraft(history[next] ?? "");
      return;
    }
    if (historyIndex < 0) return;
    const next = historyIndex + 1;
    if (next >= history.length) {
      setHistoryIndex(-1);
      setDraft("");
      return;
    }
    setHistoryIndex(next);
    setDraft(history[next] ?? "");
  }

  const log = (
    <div ref={logRef} className={variant === "terminal" ? "min-h-0 flex-1 space-y-3 overflow-auto px-4 py-4" : "max-h-72 space-y-3 overflow-auto pr-1"}>
      {variant === "terminal" ? (
        <p className="text-sm text-[var(--nx-accent)]/70">Nexus is reading the live mesh. Ask a question, or pick a prompt.</p>
      ) : null}
      {messages.map((message) => (
        <article key={message.id} className="text-sm">
          <p className="mb-1 font-mono text-[10px] tracking-wider text-[var(--nx-accent)]/60 uppercase">
            {message.role === "nexus" ? "nexus" : "you"}
            <span className="ml-2 tracking-normal text-slate-500">{message.time}</span>
          </p>
          {message.role === "operator" ? (
            <p className="text-slate-300">{message.text}</p>
          ) : message.status === "streaming" && message.text.length === 0 ? (
            <p className="text-[var(--nx-accent)]/80">Reading mesh context…</p>
          ) : (
            <Markdown text={message.text} />
          )}
          {message.status === "streaming" && message.text.length > 0 ? (
            <span className="nx-caret" aria-hidden="true" />
          ) : null}
          {message.status === "error" ? (
            <p className="mt-1 flex items-center gap-2 text-rose-300">
              {message.error ?? "The brief failed."}
              <button type="button" onClick={() => retryPrompt()} className="rounded-full border border-rose-300/40 px-2 py-0.5 text-[11px]">
                Retry
              </button>
            </p>
          ) : null}
        </article>
      ))}
    </div>
  );

  const form = (
    <form onSubmit={onSubmit} className={variant === "terminal" ? "border-t border-[var(--nx-line)] px-4 py-3" : "mt-3"}>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {suggestedPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={aiBusy}
            onClick={() => send(prompt)}
            className="rounded-full border border-[var(--nx-line)] px-2 py-1 text-left text-[11px] text-[var(--nx-ink)]/80 hover:bg-[var(--nx-accent-soft)] disabled:opacity-40"
          >
            {prompt}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        {variant === "terminal" ? <span className="font-mono text-sm text-[var(--nx-accent)]">❯</span> : null}
        <input
          ref={inputRef}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setHistoryIndex(-1);
          }}
          onKeyDown={onKeyDown}
          aria-label="Command"
          placeholder={aiBusy ? "Streaming a brief…" : "Ask about the mesh"}
          className={
            variant === "terminal"
              ? "min-w-0 flex-1 bg-transparent font-mono text-sm text-[var(--nx-ink)] outline-none placeholder:text-slate-600"
              : "min-w-0 flex-1 rounded-xl border border-[var(--nx-line)] bg-black/30 px-3 py-2 text-sm text-[var(--nx-ink)] outline-none placeholder:text-slate-500"
          }
        />
        {aiBusy ? (
          <button type="button" onClick={() => stopPrompt()} className="rounded-xl border border-rose-300/40 px-3 py-2 text-sm text-rose-200">
            Stop
          </button>
        ) : (
          <button type="submit" className="rounded-xl bg-[var(--nx-accent-soft)] px-3 py-2 text-sm text-[var(--nx-ink)]">
            Send
          </button>
        )}
      </div>
    </form>
  );

  if (variant === "panel") {
    return (
      <div className="flex min-h-48 flex-col">
        {log}
        {form}
      </div>
    );
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--nx-line)] bg-[var(--nx-panel)]">
      <header className="flex items-center justify-between gap-3 border-b border-[var(--nx-line)] px-4 py-3">
        <div>
          <p className="text-[10px] tracking-[0.22em] text-[var(--nx-accent)]/70 uppercase">AI terminal</p>
          <p className="mt-1 font-mono text-xs text-[var(--nx-ink)]">nexus@{selected?.id ?? "mesh"}:~</p>
        </div>
        <p className="hidden font-mono text-[11px] text-slate-500 sm:block">↑ history · live mesh context</p>
      </header>
      {log}
      {form}
    </section>
  );
}
