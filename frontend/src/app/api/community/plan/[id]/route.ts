import { NextRequest, NextResponse } from "next/server";
import { proxyCommunity, shouldProxyCommunity } from "@/lib/community-proxy";
import { READ_ONLY } from "@/lib/community-static";

export async function PATCH(request: NextRequest) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  return NextResponse.json({ detail: READ_ONLY }, { status: 401 });
}

export async function DELETE(request: NextRequest) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  return NextResponse.json({ detail: READ_ONLY }, { status: 401 });
}
