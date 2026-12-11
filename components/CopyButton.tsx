"use client";
// A button that copies a piece of text and says so for a moment.
import { useRef, useState } from "react";
import { copyText } from "./CodeBlock";

export default function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(null);
  const copy = async () => {
    await copyText(text);
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1500);
  };
  return (
    <button type="button" className={[className, done && "done"].filter(Boolean).join(" ")} onClick={copy}>
      {done ? "Copied" : label}
    </button>
  );
}
