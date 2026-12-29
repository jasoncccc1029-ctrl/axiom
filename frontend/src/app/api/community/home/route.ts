import { NextRequest, NextResponse } from "next/server";
import { proxyCommunity, shouldProxyCommunity } from "@/lib/community-proxy";
import { staticHome } from "@/lib/community-static";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (shouldProxyCommunity()) return proxyCommunity(request);
  return NextResponse.json(staticHome());
}
