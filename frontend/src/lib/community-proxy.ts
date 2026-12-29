import { NextRequest, NextResponse } from "next/server";

const backend = (
  process.env.API_PROXY_TARGET ||
  process.env.BACKEND_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");

/** Community APIs go to the FastAPI backend in every environment. */
export function shouldProxyCommunity(): boolean {
  return true;
}

export async function proxyCommunity(request: NextRequest): Promise<NextResponse> {
  const target = `${backend}${request.nextUrl.pathname}${request.nextUrl.search}`;
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === "host" || lower === "connection" || lower === "content-length") return;
    headers.set(key, value);
  });

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  const upstream = await fetch(target, init);
  const outHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === "transfer-encoding" || lower === "content-encoding") return;
    outHeaders.set(key, value);
  });
  return new NextResponse(upstream.body, { status: upstream.status, headers: outHeaders });
}
