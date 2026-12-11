"use client";
// The badge editor on /docs/badges: pick a creator or a project and the options, see the badge on a light and a
// dark README, and copy it as Markdown, HTML or a bare address.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import CodeBlock from "./CodeBlock";
import { profilePath } from "@/lib/paths";

type Kind = "creator" | "project";
type Pl = "mr" | "cf";
export type BadgeStart = { kind: Kind; name: string; cf: string; platform: Pl; id: string; twin: string };

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [NoInfer<T>, string])[]; onChange: (v: NoInfer<T>) => void }) {
  return (
    <div className="be-row">
      <span className="be-label">{label}</span>
      <div className="seg" role="group" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </div>
  );
}

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="be-field"><span className="be-label">{label}</span>{children}</label>
);

export default function BadgeEditor({ origin, start }: { origin: string; start: BadgeStart }) {
  const [kind, setKind] = useState<Kind>(start.kind);
  const [name, setName] = useState(start.name), [cf, setCf] = useState(start.cf);
  const [platform, setPlatform] = useState<Pl>(start.platform), [id, setId] = useState(start.id), [twin, setTwin] = useState(start.twin);
  const [metric, setMetric] = useState<"downloads" | "stars">("downloads");
  const [format, setFormat] = useState<"short" | "full">("short");
  const [style, setStyle] = useState<"flat" | "flat-square">("flat");
  const [scope, setScope] = useState<"all" | "modrinth" | "curseforge">("all");
  const [label, setLabel] = useState("");
  const [out, setOut] = useState<"md" | "html" | "url">("md");

  const { src, href } = useMemo(() => {
    const q = new URLSearchParams(), n = name.trim(), c = cf.trim(), i = id.trim(), t = twin.trim(), l = label.trim();
    let path: string, link: string;
    if (kind === "creator") {
      const who = n || "GDLev";
      if (c && c !== who) q.set("cf", c);
      if (scope !== "all") q.set("platform", scope);
      path = `/badge/${encodeURIComponent(who)}.svg`;
      link = origin + profilePath(who, c);
    } else {
      const ref = i || "better-mc-screenshots", other = platform === "mr" ? "cf" : "mr";
      const tq = t ? `?${other}=${encodeURIComponent(t)}` : "";
      if (t) q.set(other, t);
      path = `/badge/p/${platform}/${encodeURIComponent(ref)}.svg`;
      link = `${origin}/p/${platform}/${encodeURIComponent(ref)}${tq}`;
    }
    if (metric === "stars") q.set("metric", "stars");
    if (format === "full") q.set("format", "full");
    if (style === "flat-square") q.set("style", "flat-square");
    if (l) q.set("label", l);
    const qs = q.toString();
    return { src: `${origin}${path}${qs ? "?" + qs : ""}`, href: link };
  }, [kind, name, cf, platform, id, twin, metric, format, style, scope, label, origin]);

  // The preview follows the typing after a short pause, so a half-typed name does not fetch a badge per key.
  const [preview, setPreview] = useState(src);
  useEffect(() => { const t = setTimeout(() => setPreview(src), 350); return () => clearTimeout(t); }, [src]);

  const alt = metric === "stars" ? "Stars" : "Downloads";
  const code = out === "md" ? `[![${alt}](${src})](${href})` : out === "html" ? `<a href="${href}"><img src="${src}" alt="${alt}"></a>` : src;

  return (
    <div className="be">
      <div className="be-controls">
        <Seg label="Badge for" value={kind} onChange={setKind} options={[["creator", "A creator"], ["project", "A project"]]} />
        {kind === "creator" ? (
          <div className="be-fields">
            <Field label="Username"><input value={name} onChange={e => setName(e.target.value)} placeholder="GDLev" autoComplete="off" spellCheck={false} /></Field>
            <Field label="CurseForge name, if different"><input value={cf} onChange={e => setCf(e.target.value)} placeholder="Optional" autoComplete="off" spellCheck={false} /></Field>
          </div>
        ) : (
          <>
            <Seg label="Platform" value={platform} onChange={setPlatform} options={[["mr", "Modrinth"], ["cf", "CurseForge"]]} />
            <div className="be-fields">
              <Field label={platform === "mr" ? "Modrinth slug" : "CurseForge project id"}>
                <input value={id} onChange={e => setId(e.target.value)} placeholder={platform === "mr" ? "better-mc-screenshots" : "1509917"} autoComplete="off" spellCheck={false} />
              </Field>
              <Field label={platform === "mr" ? "Same project on CurseForge (id)" : "Same project on Modrinth (slug)"}>
                <input value={twin} onChange={e => setTwin(e.target.value)} placeholder="Optional, adds both together" autoComplete="off" spellCheck={false} />
              </Field>
            </div>
          </>
        )}
        <Seg label="Number" value={metric} onChange={setMetric} options={[["downloads", "Downloads"], ["stars", "Stars"]]} />
        <Seg label="Written as" value={format} onChange={setFormat} options={[["short", "118k"], ["full", "118,095"]]} />
        <Seg label="Style" value={style} onChange={setStyle} options={[["flat", "Rounded"], ["flat-square", "Square"]]} />
        {kind === "creator" && (
          <Seg label="Count" value={scope} onChange={setScope} options={[["all", "Both platforms"], ["modrinth", "Modrinth"], ["curseforge", "CurseForge"]]} />
        )}
        <div className="be-fields one">
          <Field label="Label"><input value={label} onChange={e => setLabel(e.target.value.slice(0, 40))} placeholder={metric} autoComplete="off" /></Field>
        </div>
      </div>

      <div className="be-preview" aria-live="polite">
        <div className="be-tile light"><img src={preview} alt={`${alt} badge preview on a light page`} height={20} /></div>
        <div className="be-tile dark"><img src={preview} alt={`${alt} badge preview on a dark page`} height={20} /></div>
      </div>

      <div className="be-out">
        <div className="seg small" role="group" aria-label="Copy as">
          {([["md", "Markdown"], ["html", "HTML"], ["url", "Image address"]] as const).map(([v, t]) => (
            <button key={v} type="button" aria-pressed={out === v} onClick={() => setOut(v)}>{t}</button>
          ))}
        </div>
        <CodeBlock code={code} />
      </div>
    </div>
  );
}
