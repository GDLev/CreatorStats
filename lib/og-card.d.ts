export function renderCard(name: string, s: unknown, siteHost: string): Promise<Buffer>;
export function renderCompareCard(a: { name: string; s: unknown }, b: { name: string; s: unknown }, siteHost: string): Promise<Buffer>;
export function renderHomeCard(siteHost: string): Promise<Buffer>;
