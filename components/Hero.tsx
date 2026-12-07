// Shared-element names for page transitions. An icon and a title wrapped in the same name on two pages fly
// from one to the other when you navigate between them (a project row into its project page, the home MCP
// block into the MCP docs header). A link with transitionTypes={[NO_HERO]} navigates without the flight.
import { ViewTransition, type ReactElement } from "react";

const ident = (s: string) => s.toLowerCase().replace(/[^a-z0-9_-]/g, "_");

export const projectHero = (platform: string, ref: string) => `p-${platform}-${ident(ref)}`;
export const DOCS_HERO = "docs";
export const NO_HERO = "no-hero";

type Props = { name: string; children: ReactElement };

export function HeroIcon({ name, children }: Props) {
  return <ViewTransition name={`${name}-icon`} share={{ [NO_HERO]: "none", default: "auto" }}>{children}</ViewTransition>;
}

export function HeroTitle({ name, children }: Props) {
  return <ViewTransition name={`${name}-title`} share={{ [NO_HERO]: "none", default: "hero-text" }}>{children}</ViewTransition>;
}
