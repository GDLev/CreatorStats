export function renderCard(name: string, s: unknown, siteHost: string, opts?: { animated?: boolean; progressBar?: boolean }): Promise<Buffer>;
export function renderCompareCard(a: { name: string; s: unknown }, b: { name: string; s: unknown }, siteHost: string): Promise<Buffer>;
export function renderHomeCard(name: string, s: unknown, siteHost: string): Promise<Buffer>;
