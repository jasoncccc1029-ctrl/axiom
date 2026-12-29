import type { NextConfig } from "next";

/** Server-side proxy target for `/api/*` and `/health` (local or Railway). */
const apiProxyTarget = (
  process.env.API_PROXY_TARGET ||
  process.env.BACKEND_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/community", destination: "/tongjie", permanent: false },
      { source: "/community/books", destination: "/tongjie/books", permanent: false },
      { source: "/community/plan", destination: "/tongjie/plan", permanent: false },
      { source: "/community/advice", destination: "/tongjie", permanent: false },
      { source: "/community/board", destination: "/tongjie", permanent: false },
      { source: "/community/board/:id", destination: "/tongjie/p/:id", permanent: false },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiProxyTarget}/api/:path*`,
      },
      {
        source: "/health",
        destination: `${apiProxyTarget}/health`,
      },
    ];
  },
};

export default nextConfig;
