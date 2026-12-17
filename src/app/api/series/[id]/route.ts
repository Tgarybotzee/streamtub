import { NextRequest, NextResponse } from "next/server";
import { fetchSeriesDetail } from "@/lib/play4u";

export async function GET(
  _req: NextRequest,
  context: { params: { id: string } },
) {
  try {
    const data = await fetchSeriesDetail(context.params.id);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Series not found" },
      { status: 502 },
    );
  }
}
