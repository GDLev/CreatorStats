"use client";
// A block of code with a Copy button.
import { useRef, useState } from "react";

export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const a = document.createElement("textarea");
    a.value = text; document.body.append(a); a.select(); document.execCommand("copy"); a.remove();
  }
}

export default function CodeBlock({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(null);
  const copy = async () => {
    await copyText(code);
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1500);
  };
  return (
    <div className="pre">
      <pre><code>{code}</code></pre>
      <button type="button" className={done ? "done" : undefined} onClick={copy}>{done ? "Copied" : "Copy"}</button>
    </div>
  );
}
