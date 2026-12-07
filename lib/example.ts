// The creator the home page and the docs use as an example, and the numbers shown until theirs are cached.
export const EXAMPLE_USER = "GDLev";
export type Preview = { status: number; body: { total_downloads?: number } };
export const FALLBACK: Preview = { status: 200, body: { total_downloads: 117144 } };
