import { composeReply, nodeFromPrompt } from "./composeReply.ts";
import { useSystemStore } from "../store/systemStore.ts";

let active: AbortController | null = null;

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException("Stream stopped.", "AbortError"));
    };
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function runExchange(prompt: string, nexusId: string, signal: AbortSignal) {
  const state = useSystemStore.getState();
  const reply = composeReply(prompt, {
    nodes: state.nodes,
    links: state.links,
    metrics: state.metrics,
    activity: state.activity,
    selectedNodeId: state.selectedNodeId,
  });
  if (!reply.trim()) throw new Error("Nexus returned an empty brief.");

  await wait(320, signal);
  const size = 8;
  for (let index = 0; index < reply.length; index += size) {
    if (signal.aborted) throw new DOMException("Stream stopped.", "AbortError");
    useSystemStore.getState().appendToken(nexusId, reply.slice(index, index + size));
    await wait(16, signal);
  }
  useSystemStore.getState().finishExchange(nexusId);
}

export function submitPrompt(prompt: string) {
  const text = prompt.trim();
  if (!text) return;

  if (active) {
    active.abort();
    const streaming = useSystemStore.getState().messages.find((message) => message.status === "streaming");
    if (streaming) useSystemStore.getState().failExchange(streaming.id, "Stream stopped.");
  }

  const controller = new AbortController();
  active = controller;
  const state = useSystemStore.getState();
  const named = nodeFromPrompt(text, state.nodes);
  const nexusId = state.beginExchange(text, text.toLowerCase().startsWith("select ") ? named?.id : undefined);

  void runExchange(text, nexusId, controller.signal).catch((error: unknown) => {
    const current = useSystemStore.getState().messages.find((message) => message.id === nexusId);
    if (!current || current.status !== "streaming") return;
    const message = error instanceof Error ? error.message : "The brief failed.";
    useSystemStore.getState().failExchange(nexusId, message);
  });
}

export function stopPrompt() {
  active?.abort();
}

export function retryPrompt() {
  const messages = useSystemStore.getState().messages;
  const failedIndex = messages.findLastIndex((message) => message.status === "error");
  if (failedIndex < 0) return;
  const previous = messages
    .slice(0, failedIndex)
    .findLast((message) => message.role === "operator");
  if (previous) submitPrompt(previous.text);
}
