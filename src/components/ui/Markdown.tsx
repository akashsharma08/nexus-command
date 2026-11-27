import type { ReactNode } from "react";

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;

  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) nodes.push(text.slice(last, index));
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(
        <strong key={`${keyPrefix}-${index}`} className="font-semibold text-[var(--nx-accent)]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else {
      nodes.push(
        <code key={`${keyPrefix}-${index}`} className="rounded bg-white/10 px-1 py-0.5 text-[0.92em]">
          {token.slice(1, -1)}
        </code>,
      );
    }
    last = index + token.length;
  }

  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function Markdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let listKey = 0;

  function flushList() {
    if (list.length === 0) return;
    const items = list;
    list = [];
    blocks.push(
      <ul key={`list-${listKey}`} className="mb-2 list-disc space-y-1 pl-4">
        {items.map((item, index) => (
          <li key={`${listKey}-${index}`}>{inline(item, `${listKey}-${index}`)}</li>
        ))}
      </ul>,
    );
    listKey += 1;
  }

  lines.forEach((line, index) => {
    if (line.startsWith("- ")) {
      list.push(line.slice(2));
      return;
    }
    flushList();
    if (!line.trim()) return;
    if (line.startsWith("### ")) {
      blocks.push(
        <h3 key={index} className="mt-2 mb-1 text-sm font-medium">
          {inline(line.slice(4), `h3-${index}`)}
        </h3>,
      );
      return;
    }
    if (line.startsWith("## ")) {
      blocks.push(
        <h2 key={index} className="mt-1 mb-2 text-sm tracking-wide text-[var(--nx-accent)] uppercase">
          {inline(line.slice(3), `h2-${index}`)}
        </h2>,
      );
      return;
    }
    blocks.push(
      <p key={index} className="mb-2 leading-5 last:mb-0">
        {inline(line, `p-${index}`)}
      </p>,
    );
  });

  flushList();
  return <div className="text-sm text-[var(--nx-ink)]">{blocks}</div>;
}
