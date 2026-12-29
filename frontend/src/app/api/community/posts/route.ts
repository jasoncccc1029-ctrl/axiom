import { NextRequest, NextResponse } from "next/server";
import { proxyCommunity, shouldProxyCommunity } from "@/lib/community-proxy";
import { READ_ONLY, staticPosts } from "@/lib/community-static";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  const q = request.nextUrl.searchParams;
  return NextResponse.json(
    staticPosts({
      kind: q.get("kind"),
      board: q.get("board"),
      q: q.get("q"),
      author: q.get("author"),
      book_id: q.get("book_id"),
    })
  );
}

export async function POST(request: NextRequest) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  return NextResponse.json({ detail: READ_ONLY }, { status: 401 });
}
