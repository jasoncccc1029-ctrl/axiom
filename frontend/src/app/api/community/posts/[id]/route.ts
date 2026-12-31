import { NextRequest, NextResponse } from "next/server";
import { proxyCommunity, shouldProxyCommunity } from "@/lib/community-proxy";
import { READ_ONLY, staticPostDetail } from "@/lib/community-static";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  const { id } = await params;
  const post = staticPostDetail(Number(id));
  if (!post) return NextResponse.json({ detail: "找不到這篇文章" }, { status: 404 });
  return NextResponse.json(post);
}

export async function PATCH(request: NextRequest) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  return NextResponse.json({ detail: READ_ONLY }, { status: 401 });
}

export async function DELETE(request: NextRequest) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  return NextResponse.json({ detail: READ_ONLY }, { status: 401 });
}
