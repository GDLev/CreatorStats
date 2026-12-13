"use client";
// A button that copies a piece of text. Both labels sit in the same spot, so the button keeps its size while
// the label swaps to a tick and "Copied" and back.
import { useRef, useState, type ReactNode } from "react";
import { copyText } from "./CodeBlock";
import { CheckIcon } from "./icons";

export default function CopyButton({ text, label, className }: { text: string; label: ReactNode; className?: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(null);
  const copy = async () => {
    await copyText(text);
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1600);
  };
  return (
    <button type="button" className={["cbtn", className, done && "done"].filter(Boolean).join(" ")} onClick={copy}>
      <span className="cbtn-l" aria-hidden={done}>{label}</span>
      <span className="cbtn-d" aria-hidden={!done}><CheckIcon />Copied</span>
      <span className="sr" aria-live="polite">{done ? "Copied" : ""}</span>
    </button>
  );
}
