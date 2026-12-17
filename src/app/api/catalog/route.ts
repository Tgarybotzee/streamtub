import { NextRequest, NextResponse } from "next/server";
import { fetchCatalog } from "@/lib/play4u";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const data = await fetchCatalog({
      page: sp.get("page") ? Number(sp.get("page")) : null,
      tag: sp.get("tag"),
      genre: sp.get("genre"),
      lang: sp.get("lang"),
      industry: sp.get("industry"),
      cat: sp.get("cat"),
      type: sp.get("type"),
      platform: sp.get("platform"),
    });
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed loading catalog" },
      { status: 502 },
    );
  }
}
