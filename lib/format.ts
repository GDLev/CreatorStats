// Number and date formatting shared by the pages.
export const fmt = (n: number | null | undefined) => (n == null ? "—" : Number(n).toLocaleString("en-US"));

export const fmtDate = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
