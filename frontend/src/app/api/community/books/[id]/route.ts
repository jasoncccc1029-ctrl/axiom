import { NextRequest, NextResponse } from "next/server";
import { proxyCommunity, shouldProxyCommunity } from "@/lib/community-proxy";
import { staticBook } from "@/lib/community-static";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  const { id } = await params;
  const book = staticBook(Number(id));
  if (!book) return NextResponse.json({ detail: "找不到這本書" }, { status: 404 });
  return NextResponse.json(book);
}
