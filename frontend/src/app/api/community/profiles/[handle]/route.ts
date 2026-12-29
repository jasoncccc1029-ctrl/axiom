import { NextRequest, NextResponse } from "next/server";
import { proxyCommunity, shouldProxyCommunity } from "@/lib/community-proxy";
import { staticPosts } from "@/lib/community-static";

export async function GET(request: NextRequest, { params }: { params: Promise<{ handle: string }> }) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  const { handle } = await params;
  const rows = staticPosts({ author: handle });
  const first = rows[0];
  if (!first) return NextResponse.json({ detail: "找不到這個人" }, { status: 404 });
  return NextResponse.json({
    handle,
    name: first.author_name,
    grade: first.author_grade || "",
    city: first.author_city || "",
    bio: "",
    hue: first.author_hue ?? 200,
    post_count: rows.length,
  });
}
