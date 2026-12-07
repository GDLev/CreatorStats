// Process-wide state (caches, rate-limit buckets, the users log). Next.js bundles pages and route handlers
// separately, so a plain module-level Map could exist twice; keeping it on globalThis makes it one.
const g = globalThis as typeof globalThis & { __creatorstats?: Record<string, unknown> };
const store = (g.__creatorstats ??= {});

export function shared<T>(key: string, make: () => T): T {
  if (!(key in store)) store[key] = make();
  return store[key] as T;
}
