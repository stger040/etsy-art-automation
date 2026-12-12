import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Temporary diagnostic route — not part of the pipeline. Added to debug why
 * freshly-inserted pipeline_batches rows weren't showing up in
 * /api/pipeline/status's "order by started_at desc limit 20" query even
 * though pipeline_runs rows referencing them (via FK) were showing up fine.
 * Safe to delete once that's understood.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const secret = url.searchParams.get("secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = url.searchParams.get("id");

  const [{ count }] = await query<{ count: string }>(`select count(*) as count from pipeline_batches`);
  const byId = id ? await query(`select * from pipeline_batches where id = $1`, [id]) : null;
  const top5 = await query(`select id, started_at, status from pipeline_batches order by started_at desc limit 5`);
  const bottom5 = await query(`select id, started_at, status from pipeline_batches order by started_at asc limit 5`);

  return NextResponse.json(
    { totalCount: count, byId, top5, bottom5 },
    { headers: { "Cache-Control": "no-store, max-age=0, must-revalidate" } }
  );
}
