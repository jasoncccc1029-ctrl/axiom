import { NextRequest, NextResponse } from "next/server";
import { proxyCommunity, shouldProxyCommunity } from "@/lib/community-proxy";
import { READ_ONLY, staticBooks } from "@/lib/community-static";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  const subject = request.nextUrl.searchParams.get("subject");
  return NextResponse.json(staticBooks(subject));
}

export async function POST(request: NextRequest) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  return NextResponse.json({ detail: READ_ONLY }, { status: 401 });
}
