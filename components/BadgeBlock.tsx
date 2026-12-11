// A README badge for the page's creator or project: how it looks, and the Markdown to paste.
import CodeBlock from "./CodeBlock";

export default function BadgeBlock({ title, src, href, alt }: { title: string; src: string; href: string; alt: string }) {
  return (
    <section className="bdg">
      <div className="bdg-head">
        <h2>{title}</h2>
        <img src={src} alt={`${alt} badge`} height={20} />
      </div>
      <CodeBlock code={`[![${alt}](${src})](${href})`} />
      <p className="bdg-note">Updates every hour. Options such as <code>?style=flat-square</code> and <code>?metric=stars</code> are in the <a href="/docs/api#badges">API docs</a>.</p>
    </section>
  );
}
