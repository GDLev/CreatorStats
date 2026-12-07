// Site addresses built from names, shared by server pages and client components.
export const profilePath = (name: string, cf = "") =>
  `/u/${encodeURIComponent(name)}${cf && cf !== name ? `?cf=${encodeURIComponent(cf)}` : ""}`;
