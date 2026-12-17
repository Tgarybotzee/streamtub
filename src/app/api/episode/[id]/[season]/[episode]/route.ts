import { NextRequest, NextResponse } from "next/server";
import { fetchEpisodeDetail } from "@/lib/play4u";

export async function GET(
  _req: NextRequest,
  context: { params: { id: string; season: string; episode: string } },
) {
  try {
    const season = Number(context.params.season) || 1;
    const episode = Number(context.params.episode) || 1;
    const data = await fetchEpisodeDetail(context.params.id, season, episode);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Episode not found" },
      { status: 502 },
    );
  }
}
