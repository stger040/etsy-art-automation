import { neon } from "@neondatabase/serverless";
import { requireEnv } from "./env";

let cached: ReturnType<typeof neon> | null = null;

/** Lazily-created Neon HTTP query function, shared across a single invocation. */
export function db() {
  if (!cached) {
    // The Neon serverless driver issues queries as plain fetch() calls under
    // the hood, and Next.js patches global fetch to apply its own Data Cache
    // by default — byte-identical, parameterless queries (e.g. "select *
    // from pipeline_batches order by started_at desc limit 20") can get
    // cached at that layer and keep returning the same stale rows across
    // many separate requests/deployments, independent of this route's own
    // Cache-Control header on its HTTP response (that only governs the
    // browser/CDN cache of the final response, not Next's internal cache of
    // the fetch() call that produced it). fetchOptions here is merged into
    // that underlying fetch() call, so this opts every query out of it.
    cached = neon(requireEnv("DATABASE_URL"), { fetchOptions: { cache: "no-store" } });
  }
  return cached;
}

/** Convenience helper for parameterized queries: query<Row>('select ... where id = $1', [id]) */
export async function query<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const sql = db();
  const rows = await sql(text, params);
  return rows as T[];
}
