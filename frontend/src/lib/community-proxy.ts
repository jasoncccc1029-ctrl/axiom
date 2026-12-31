import { NextRequest, NextResponse } from "next/server";

const backend = (
  process.env.API_PROXY_TARGET ||
  process.env.BACKEND_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");

const CACHE_TTL_MS = 15_000;

type CachedGet = {
  expires: number;
  status: number;
  headers: [string, string][];
  body: ArrayBuffer;
};

const getCache = new Map<string, CachedGet>();

/** Community APIs go to the FastAPI backend in every environment. */
export function shouldProxyCommunity(): boolean {
  return true;
}

function cacheableGet(request: NextRequest): boolean {
  if (request.method !== "GET") return false;
  if (request.headers.get("authorization")) return false;
  const path = request.nextUrl.pathname;
  if (path === "/api/community/posts" || path === "/api/community/books" || path === "/api/community/countdown") {
    return true;
  }
  return /^\/api\/community\/books\/\d+$/.test(path);
}

function cacheKey(request: NextRequest): string {
  return `${request.nextUrl.pathname}${request.nextUrl.search}`;
}

function cachedResponse(hit: CachedGet): NextResponse {
  return new NextResponse(hit.body.slice(0), {
    status: hit.status,
    headers: hit.headers,
  });
}

export async function proxyCommunity(request: NextRequest): Promise<NextResponse> {
  const key = cacheKey(request);
  if (cacheableGet(request)) {
    const hit = getCache.get(key);
    if (hit && hit.expires > Date.now()) return cachedResponse(hit);
  } else if (request.method !== "GET" && request.method !== "HEAD") {
    getCache.clear();
  }

  const target = `${backend}${request.nextUrl.pathname}${request.nextUrl.search}`;
  const headers = new Headers();
  request.headers.forEach((value, headerKey) => {
    const lower = headerKey.toLowerCase();
    if (lower === "host" || lower === "connection" || lower === "content-length") return;
    headers.set(lower, value);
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
  upstream.headers.forEach((value, headerKey) => {
    const lower = headerKey.toLowerCase();
    if (lower === "transfer-encoding" || lower === "content-encoding") return;
    outHeaders.set(headerKey, value);
  });

  if (cacheableGet(request) && upstream.ok) {
    const body = await upstream.arrayBuffer();
    getCache.set(key, {
      expires: Date.now() + CACHE_TTL_MS,
      status: upstream.status,
      headers: [...outHeaders.entries()],
      body,
    });
    return new NextResponse(body.slice(0), { status: upstream.status, headers: outHeaders });
  }

  return new NextResponse(upstream.body, { status: upstream.status, headers: outHeaders });
}
