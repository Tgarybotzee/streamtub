import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const domain = req.nextUrl.searchParams.get("domain")?.trim() || "5gvci.com";
  const zoneId = Number(req.nextUrl.searchParams.get("zone")) || 12570155;

  const safeDomain = domain.replace(/[^a-zA-Z0-9.-]/g, "");
  const body = `self.options = {
    "domain": "${safeDomain}",
    "zoneId": ${zoneId}
}
self.lary = ""
importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "Service-Worker-Allowed": "/",
    },
  });
}
