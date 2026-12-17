import { NextRequest, NextResponse } from "next/server";
import { searchPlay4u } from "@/lib/play4u";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const page = Number(req.nextUrl.searchParams.get("page") ?? 1) || 1;
    if (!q) {
      return NextResponse.json({
        query: "",
        count: 0,
        countText: "0 titles",
        noResults: true,
        items: [],
        pagination: { current: 1, pages: 1, next: null, prev: null, total: 0 },
      });
    }
    const data = await searchPlay4u(q, page);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Search failed" },
      { status: 502 },
    );
  }
}
