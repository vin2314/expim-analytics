import { useState } from "react";

export function SqlBlock({ title, sql }: { title: string; sql: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(sql);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="sql">
      <header>
        <span>{title}</span>
        <button className="btn secondary" type="button" onClick={() => void copy()}>
          {copied ? "Скопировано" : "Копировать"}
        </button>
      </header>
      <pre>
        <code>{sql}</code>
      </pre>
    </div>
  );
}
