// The README badge for the page's creator or project: the badge itself, a button that copies its Markdown,
// and a link to the badge editor with this creator or project filled in.
import CopyButton from "./CopyButton";
import NavLink from "./NavLink";

export default function BadgeBlock({ src, href, editor }: { src: string; href: string; editor: string }) {
  return (
    <section className="bdg" aria-label="README badge">
      <img src={src} alt="Downloads badge" height={20} />
      <CopyButton className="bdg-copy" text={`[![Downloads](${src})](${href})`} label="Copy for README" />
      <NavLink className="bdg-edit" href={editor}>Customize</NavLink>
    </section>
  );
}
